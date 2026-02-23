import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { AuthService } from '../services/api';

const SignupPage = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        name: '',
        role: 'EMPLOYEE',
        department: 'ENGINEERING'
    });
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        try {
            await AuthService.signup(formData);
            alert("Registration Successful! Please log in.");
            navigate('/'); // Send to login page
        } catch (err) {
            // This catches the "Manager already exists" error from your Java backend!
            setError(err.response?.data || "Registration failed. Please try again.");
        }
    };

    return (
        <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: "100vh", backgroundColor: "#f8f9fa" }}>
            <Card style={{ width: '450px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
                <Card.Body className="p-5">
                    <h2 className="text-center mb-4 text-primary">Create Account</h2>
                    {error && <Alert variant="danger">{error}</Alert>}

                    <Form onSubmit={handleSignup}>
                        <Form.Group className="mb-3">
                            <Form.Label>Full Name</Form.Label>
                            <Form.Control type="text" name="name" required onChange={handleChange} />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Username</Form.Label>
                            <Form.Control type="text" name="username" required onChange={handleChange} />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Password</Form.Label>
                            <Form.Control type="password" name="password" required onChange={handleChange} />
                        </Form.Group>

                        <div className="d-flex gap-3 mb-4">
                            <Form.Group className="w-50">
                                <Form.Label>Role</Form.Label>
                                <Form.Select name="role" value={formData.role} onChange={handleChange}>
                                    <option value="EMPLOYEE">Employee</option>
                                    <option value="MANAGER">Manager</option>
                                    <option value="ADMIN">Finance Admin</option>
                                </Form.Select>
                            </Form.Group>
                            <Form.Group className="w-50">
                                <Form.Label>Department</Form.Label>
                                <Form.Select name="department" value={formData.department} onChange={handleChange}>
                                    <option value="HR">HR</option>
                                    <option value="ENGINEERING">Engineering</option>
                                    <option value="MARKETING">Marketing</option>
                                    <option value="IT">IT</option>
                                    <option value="OPERATIONS">Operations</option>
                                </Form.Select>
                            </Form.Group>
                        </div>

                        <Button variant="success" type="submit" className="w-100 mb-3">Register</Button>
                        <div className="text-center">
                            <Link to="/" className="text-decoration-none">Already have an account? Log in here.</Link>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default SignupPage;