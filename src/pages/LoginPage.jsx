import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { AuthService } from '../services/api';

const LoginPage = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await AuthService.login({ username, password });

            // The backend now sends an object containing { token, user }
            const { token, user } = res.data;

            // Save BOTH to localStorage
            localStorage.setItem('finclaim_jwt', token); // Save the JWT
            localStorage.setItem('finclaim_user', JSON.stringify(user));

            if (user.role === 'EMPLOYEE') navigate('/employee');
            else if (user.role === 'MANAGER') navigate('/manager');
            else if (user.role === 'ADMIN') navigate('/admin');

        } catch (err) {
            const errorData = err.response?.data;
            const errorMessage = typeof errorData === 'string'
                ? errorData
                : "System Error: Invalid username or password.";
            setError(errorMessage);
        }
    };

    return (
        <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: "100vh", backgroundColor: "#f8f9fa" }}>
            <Card style={{ width: '400px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
                <Card.Body className="p-5">
                    <h2 className="text-center mb-4 text-primary">FinClaim-D</h2>
                    <p className="text-center text-muted mb-4">Secure Portal Login</p>

                    {error && <Alert variant="danger">{error}</Alert>}

                    <Form onSubmit={handleLogin}>
                        <Form.Group className="mb-3">
                            <Form.Label>Username</Form.Label>
                            <Form.Control type="text" required value={username} onChange={(e) => setUsername(e.target.value)} />
                        </Form.Group>

                        <Form.Group className="mb-4">
                            <Form.Label>Password</Form.Label>
                            <Form.Control type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        </Form.Group>

                        <Button variant="primary" type="submit" className="w-100 mb-3">Secure Login</Button>
                        <div className="text-center">
                            <Link to="/signup" className="text-decoration-none">New here? Create an account.</Link>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default LoginPage;