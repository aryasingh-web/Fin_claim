import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Button, ProgressBar, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ClaimService, BudgetService } from '../services/api';

const ManagerDashboard = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({ name: '', role: '', department: '' });
    const [pendingClaims, setPendingClaims] = useState([]);
    const [historyClaims, setHistoryClaims] = useState([]); // NEW STATE
    const [budgetData, setBudgetData] = useState({ limit: 0, used: 0 });

    useEffect(() => {
        const session = localStorage.getItem('finclaim_user');
        if (!session) { navigate('/'); return; }
        const parsedUser = JSON.parse(session);
        setUser(parsedUser);
        fetchData(parsedUser.department);
    }, [navigate]);

    const fetchData = async (department) => {
        try {
            const budgetRes = await BudgetService.getBudgetByDept(department);
            const bData = budgetRes.data;
            setBudgetData({ limit: bData.totalLimit || 0, used: bData.usedAmount || 0 });

            const claimsRes = await ClaimService.getAllClaims();

            // Pending Queue
            setPendingClaims(claimsRes.data.filter(c => c.status === 'PENDING_MANAGER' && c.budget?.department === department));

            // History Queue (Everything that is NOT pending manager)
            setHistoryClaims(claimsRes.data.filter(c => c.status !== 'PENDING_MANAGER' && c.status !== 'DRAFT' && c.budget?.department === department));
        } catch (error) {
            console.error("Error fetching data", error);
        }
    };

    const handleApprove = async (claimId) => {
        try {
            await ClaimService.approveClaim(claimId, 'MANAGER', user.name);
            fetchData(user.department);
        } catch (error) { alert("Error approving claim"); }
    };

    // --- NEW: REJECT HANDLER ---
    const handleReject = async (claimId) => {
        const remark = window.prompt("Please enter a reason for rejection:");
        if (remark === null || remark.trim() === "") {
            alert("Rejection cancelled: A remark is required.");
            return;
        }
        try {
            await ClaimService.rejectClaim(claimId, user.name, remark);
            fetchData(user.department);
        } catch (error) { alert("Error rejecting claim"); }
    };

    const budgetPercentage = budgetData.limit > 0 ? ((budgetData.used / budgetData.limit) * 100).toFixed(1) : 0;
    const getBadge = (status) => <Badge bg={status === 'APPROVED' ? 'success' : status === 'REJECTED' ? 'danger' : status === 'PAID' ? 'dark' : 'info'}>{status}</Badge>;

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between mb-4">
                <h2>Manager Portal 👋</h2>
                <Button variant="outline-danger" onClick={() => { localStorage.clear(); navigate('/'); }}>Logout</Button>
            </div>

            <Card className="shadow-sm mb-4 border-primary">
                <Card.Body>
                    <h5>Team Budget ({user.department})</h5>
                    <div className="d-flex justify-content-between mb-1"><span>Used: ${budgetData.used}</span><span>Limit: ${budgetData.limit}</span></div>
                    <ProgressBar now={budgetPercentage} label={`${budgetPercentage}%`} variant={budgetPercentage > 90 ? "danger" : "success"} />
                </Card.Body>
            </Card>

            {/* ACTION REQUIRED TABLE */}
            <Card className="shadow-sm mb-4">
                <Card.Header className="bg-dark text-white">Action Required: Pending Approvals</Card.Header>
                <Card.Body>
                    <Table striped hover responsive align="middle">
                        <thead><tr><th>ID</th><th>Employee</th><th>Description</th><th>Amount</th><th>Action</th></tr></thead>
                        <tbody>
                        {pendingClaims.length === 0 ? <tr><td colSpan="5" className="text-center">No pending claims.</td></tr> : pendingClaims.map(c => (
                            <tr key={c.id}>
                                <td>#{c.id}</td><td><strong>{c.employeeName}</strong></td><td>{c.description}</td>
                                <td><Badge bg={c.amount > 1000 ? 'danger' : 'secondary'}>${c.amount}</Badge></td>
                                <td>
                                    <Button variant="success" size="sm" className="me-2" onClick={() => handleApprove(c.id)}>Approve</Button>
                                    <Button variant="danger" size="sm" onClick={() => handleReject(c.id)}>Reject</Button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>

            {/* NEW: HISTORY TABLE */}
            <Card className="shadow-sm border-secondary">
                <Card.Header className="bg-secondary text-white">Department Claim History</Card.Header>
                <Card.Body>
                    <Table striped hover responsive align="middle">
                        <thead><tr><th>ID</th><th>Employee</th><th>Amount</th><th>Status</th><th>Remark</th></tr></thead>
                        <tbody>
                        {historyClaims.length === 0 ? <tr><td colSpan="5" className="text-center">No history available.</td></tr> : historyClaims.map(c => (
                            <tr key={c.id}>
                                <td>#{c.id}</td><td><strong>{c.employeeName}</strong></td><td>${c.amount}</td>
                                <td>{getBadge(c.status)}</td>
                                <td className="text-danger small">{c.remark || '-'}</td>
                            </tr>
                        ))}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>
        </Container>
    );
};
export default ManagerDashboard;