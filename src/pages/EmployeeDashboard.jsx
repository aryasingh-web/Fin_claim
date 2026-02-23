import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ClaimService, BudgetService, AuthService } from '../services/api';

const EmployeeDashboard = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState({ name: '', role: '', department: '' });
    const [managerName, setManagerName] = useState('Loading...');
    const [claims, setClaims] = useState([]);
    const [budgetData, setBudgetData] = useState({ limit: 0, used: 0 });

    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('Travel');
    const [description, setDescription] = useState('');
    const [proofUrl, setProofUrl] = useState(''); // NEW STATE

    useEffect(() => {
        const session = localStorage.getItem('finclaim_user');
        if (!session) { navigate('/'); return; }
        const parsedUser = JSON.parse(session);
        setUser(parsedUser);
        fetchDashboardData(parsedUser);
    }, [navigate]);

    const fetchDashboardData = async (currentUser) => {
        try {
            // 1. Get Manager Name
            const mgrRes = await AuthService.getManagerName(currentUser.department);
            setManagerName(mgrRes.data);

            // 2. Get Department Budget
            const budgetRes = await BudgetService.getBudgetByDept(currentUser.department);
            const bData = budgetRes.data;
            setBudgetData({
                limit: bData.totalLimit || bData.limit || 0,
                used: bData.usedAmount || bData.used || 0
            });

            // 3. Get ONLY My Claims
            const claimsRes = await ClaimService.getAllClaims();
            const myClaims = claimsRes.data.filter(c => c.employeeName === currentUser.name);
            setClaims(myClaims);
        } catch (error) {
            console.error("Error fetching data", error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await ClaimService.submitClaim({
                department: user.department,
                amount: parseFloat(amount),
                category: category,
                description: description,
                employeeName: user.name,
                proofUrl: proofUrl // SEND UNIQUE URL
            });
            alert("Claim Submitted Successfully!");
            window.location.reload();
        } catch (error) {
            alert(error.response?.data || "Error submitting claim.");
        }
    };

    const getStatusBadge = (status) => {
        const map = { 'APPROVED': 'success', 'PENDING_MANAGER': 'warning', 'PENDING_FINANCE': 'info', 'REJECTED': 'danger', 'PAID': 'dark' };
        return <Badge bg={map[status] || 'secondary'}>{status}</Badge>;
    };

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>Welcome, {user.name} 👋</h2>
                    <p className="text-muted mb-0">
                        <strong>Department:</strong> {user.department} | <strong>Reporting Manager:</strong> {managerName}
                    </p>
                </div>
                <Button variant="outline-danger" onClick={() => { localStorage.clear(); navigate('/'); }}>Logout</Button>
            </div>

            <Row>
                <Col md={4}>
                    <Card className="shadow-sm mb-4">
                        <Card.Header className="bg-primary text-white">Submit New Claim</Card.Header>
                        <Card.Body>
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Amount ($)</Form.Label>
                                    <Form.Control type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Receipt Proof URL</Form.Label>
                                    <Form.Control type="url" placeholder="https://drive.google.com/..." required value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} />
                                    <Form.Text className="text-muted">Must be a unique link to your receipt.</Form.Text>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Category</Form.Label>
                                    <Form.Select value={category} onChange={(e) => setCategory(e.target.value)}>
                                        <option>Travel</option><option>Food</option><option>Software</option><option>Office Supplies</option>
                                    </Form.Select>
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control as="textarea" rows={2} required value={description} onChange={(e) => setDescription(e.target.value)} />
                                </Form.Group>
                                <Button variant="success" type="submit" className="w-100">Submit Claim</Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={8}>
                    <Card className="shadow-sm mb-4">
                        <Card.Header className="bg-dark text-white">{user.department} Budget Overview</Card.Header>
                        <Card.Body style={{ height: '250px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={[{ name: 'Budget', Used: budgetData.used, Remaining: budgetData.limit - budgetData.used }]} layout="vertical" margin={{ left: 50, right: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" domain={[0, budgetData.limit]} />
                                    <YAxis dataKey="name" type="category" />
                                    <Tooltip /><Legend />
                                    <Bar dataKey="Used" stackId="a" fill="#ffc107" />
                                    <Bar dataKey="Remaining" stackId="a" fill="#28a745" />
                                </BarChart>
                            </ResponsiveContainer>
                        </Card.Body>
                    </Card>

                    <Card className="shadow-sm">
                        <Card.Header className="bg-secondary text-white">My Claims History</Card.Header>
                        <Card.Body>
                            <Table striped hover responsive>
                                <thead>
                                <tr><th>ID</th><th>Category</th><th>Description</th><th>Proof URL</th><th>Amount</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                {claims.length === 0 ? (
                                    <tr><td colSpan="6" className="text-center">No claims submitted yet.</td></tr>
                                ) : (
                                    claims.map(c => (
                                        <tr key={c.id}>
                                            <td>#{c.id}</td><td>{c.category}</td><td>{c.description}</td>
                                            <td><a href={c.proofUrl} target="_blank" rel="noreferrer">View</a></td>
                                            <td>${c.amount}</td><td>{getStatusBadge(c.status)}</td>
                                        </tr>
                                    ))
                                )}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};
export default EmployeeDashboard;