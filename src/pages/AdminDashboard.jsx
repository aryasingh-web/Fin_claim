import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Button, Badge, Row, Col, Form, ProgressBar, Pagination } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ClaimService, BudgetService } from '../services/api';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({ name: '', role: '', department: '' });
    const [budgets, setBudgets] = useState([]);
    const [filterDept, setFilterDept] = useState('ALL');

    const [financeQueue, setFinanceQueue] = useState([]);
    const [paymentQueue, setPaymentQueue] = useState([]);
    const [historyQueue, setHistoryQueue] = useState([]);

    // --- NEW: BACKEND PAGINATION STATES ---
    const [currentPage, setCurrentPage] = useState(0); // Spring Boot pages start at 0!
    const [totalPages, setTotalPages] = useState(0);
    const itemsPerPage = 5;

    useEffect(() => {
        const session = localStorage.getItem('finclaim_user');
        if (!session) { navigate('/'); return; }
        setUser(JSON.parse(session));
    }, [navigate]);

    // Fetch data when filter, role, OR page changes
    useEffect(() => {
        if (user.role === 'ADMIN') fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterDept, user.role, currentPage]);

    // Reset to page 0 whenever the department filter changes
    useEffect(() => {
        setCurrentPage(0);
    }, [filterDept]);

    const fetchData = async () => {
        try {
            // 1. Fetch Budgets
            const budgetsRes = await BudgetService.getAllBudgets();
            setBudgets(budgetsRes.data);

            // 2. Fetch Active Queues (We still get all active ones since queues are small)
            const claimsRes = await ClaimService.getAllClaims();
            const filteredActive = filterDept === 'ALL' ? claimsRes.data : claimsRes.data.filter(c => c.budget.department === filterDept);

            setFinanceQueue(filteredActive.filter(c => c.status === 'PENDING_FINANCE'));
            setPaymentQueue(filteredActive.filter(c => c.status === 'APPROVED'));

            // 3. --- FETCH STRICTLY PAGINATED HISTORY FROM SPRING BOOT ---
            const historyRes = await ClaimService.getClaimHistory(filterDept, currentPage, itemsPerPage);

            // Spring returns a Page object. The data is in '.content' and the page count is in '.totalPages'
            setHistoryQueue(historyRes.data.content);
            setTotalPages(historyRes.data.totalPages);

        } catch (error) { console.error("Error fetching admin data", error); }
    };

    const handleUpdateBudget = async (id, current, dept) => {
        const newLimit = window.prompt(`New limit for ${dept}:`, current);
        if (newLimit && !isNaN(newLimit)) {
            await BudgetService.updateBudget(id, parseFloat(newLimit));
            fetchData();
        }
    };

    const handleApprove = async (id) => { await ClaimService.approveClaim(id, 'ADMIN', user.name); fetchData(); };
    const handlePay = async (id) => { await ClaimService.processPayment(id, user.name); fetchData(); };
    const handleReject = async (claimId) => {
        const remark = window.prompt("Please enter a reason for rejection:");
        if (remark) {
            await ClaimService.rejectClaim(claimId, user.name, remark);
            fetchData();
        }
    };

    const getBadge = (status) => <Badge bg={status === 'PAID' ? 'dark' : 'danger'}>{status}</Badge>;

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between mb-4">
                <h2>Finance Admin Portal 💼</h2>
                <div className="d-flex gap-3">
                    <Form.Select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                        <option value="ALL">All Departments</option>
                        <option value="HR">HR</option>
                        <option value="ENGINEERING">Engineering</option>
                        <option value="IT">IT</option>
                        <option value="MARKETING">Marketing</option>
                        <option value="OPERATIONS">Operations</option>
                    </Form.Select>
                    <Button variant="outline-danger" onClick={() => { localStorage.clear(); navigate('/'); }}>Logout</Button>
                </div>
            </div>

            <Row>
                {/* MASTER BUDGET */}
                <Col md={12} className="mb-4">
                    <Card className="shadow-sm border-info">
                        <Card.Header className="bg-info text-white fw-bold">Department Budgets (Master Control)</Card.Header>
                        <Card.Body>
                            <Table striped hover responsive align="middle">
                                <thead><tr><th>Department</th><th>Used</th><th>Limit</th><th>Action</th></tr></thead>
                                <tbody>
                                {budgets.map(b => (
                                    <tr key={b.id}>
                                        <td><strong>{b.department}</strong></td><td>${b.usedAmount}</td><td>${b.totalLimit}</td>
                                        <td><Button variant="outline-primary" size="sm" onClick={() => handleUpdateBudget(b.id, b.totalLimit, b.department)}>Edit Limit</Button></td>
                                    </tr>
                                ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>

                {/* FINANCE QUEUE */}
                <Col md={12} className="mb-4">
                    <Card className="shadow-sm border-warning">
                        <Card.Header className="bg-warning text-dark fw-bold">Review Required (> $1000)</Card.Header>
                        <Card.Body>
                            <Table striped hover responsive align="middle">
                                <thead><tr><th>ID</th><th>Department</th><th>Employee</th><th>Description</th><th>Proof URL</th><th>Amount</th><th>Action</th></tr></thead>
                                <tbody>
                                {financeQueue.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">No high-value claims require review.</td></tr> : financeQueue.map(c => (
                                    <tr key={c.id}>
                                        <td>#{c.id}</td><td><Badge bg="secondary">{c.budget.department}</Badge></td><td><strong>{c.employeeName}</strong></td>
                                        <td>{c.description}</td>
                                        <td><a href={c.proofUrl} target="_blank" rel="noreferrer">View Receipt</a></td>
                                        <td><Badge bg="danger">${c.amount}</Badge></td>
                                        <td>
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleApprove(c.id)}>Approve</Button>
                                            <Button variant="danger" size="sm" onClick={() => handleReject(c.id)}>Reject</Button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>

                {/* PAYMENT QUEUE */}
                <Col md={12} className="mb-4">
                    <Card className="shadow-sm border-success">
                        <Card.Header className="bg-success text-white fw-bold">Ready to Pay</Card.Header>
                        <Card.Body>
                            <Table striped hover responsive align="middle">
                                <thead><tr><th>ID</th><th>Department</th><th>Employee</th><th>Description</th><th>Proof URL</th><th>Amount</th><th>Action</th></tr></thead>
                                <tbody>
                                {paymentQueue.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">No claims awaiting payment.</td></tr> : paymentQueue.map(c => (
                                    <tr key={c.id}>
                                        <td>#{c.id}</td><td><Badge bg="secondary">{c.budget.department}</Badge></td><td><strong>{c.employeeName}</strong></td>
                                        <td>{c.description}</td>
                                        <td><a href={c.proofUrl} target="_blank" rel="noreferrer">View Receipt</a></td>
                                        <td><strong>${c.amount}</strong></td>
                                        <td>
                                            <Button variant="success" size="sm" className="me-2" onClick={() => handlePay(c.id)}>Pay</Button>
                                            <Button variant="danger" size="sm" onClick={() => handleReject(c.id)}>Reject</Button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>

                {/* ADMIN HISTORY (BACKEND PAGINATED) */}
                <Col md={12} className="mb-5">
                    <Card className="shadow-sm border-secondary">
                        <Card.Header className="bg-secondary text-white fw-bold">Admin Processing History</Card.Header>
                        <Card.Body>
                            <Table striped hover responsive align="middle">
                                <thead><tr><th>ID</th><th>Department</th><th>Employee</th><th>Description</th><th>Amount</th><th>Status</th><th>Remark</th></tr></thead>
                                <tbody>
                                {historyQueue.length === 0 ? <tr><td colSpan="7" className="text-center text-muted">No history available.</td></tr> : historyQueue.map(c => (
                                    <tr key={c.id}>
                                        <td>#{c.id}</td><td><Badge bg="secondary">{c.budget.department}</Badge></td><td><strong>{c.employeeName}</strong></td>
                                        <td>{c.description}</td>
                                        <td>${c.amount}</td>
                                        <td>{getBadge(c.status)}</td>
                                        <td className="text-danger small">{c.remark || '-'}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </Table>

                            {/* --- BACKEND PAGINATION CONTROLS --- */}
                            {totalPages > 1 && (
                                <Pagination className="justify-content-center mt-3">
                                    <Pagination.Prev
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 0))}
                                        disabled={currentPage === 0}
                                    />
                                    {/* Display page number + 1 so the user sees "Page 1" instead of "Page 0" */}
                                    <Pagination.Item active>Page {currentPage + 1} of {totalPages}</Pagination.Item>

                                    <Pagination.Next
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages - 1))}
                                        disabled={currentPage === totalPages - 1}
                                    />
                                </Pagination>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default AdminDashboard;