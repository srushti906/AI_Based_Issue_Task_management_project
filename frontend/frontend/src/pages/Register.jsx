import { useState } from "react";
import { TextField, Button, Container, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "DEVELOPER"
  });

  const handleRegister = async () => {
    try {
      await API.post("/auth/register", form);
      alert("Registered successfully!");
      navigate("/");
    } catch (err) {
      alert("Registration failed");
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" mb={3}>
        Register
      </Typography>

      <TextField
        label="Name"
        fullWidth
        sx={{ mb: 2 }}
        onChange={(e) =>
          setForm({ ...form, name: e.target.value })
        }
      />

      <TextField
        label="Email"
        fullWidth
        sx={{ mb: 2 }}
        onChange={(e) =>
          setForm({ ...form, email: e.target.value })
        }
      />

      <TextField
        label="Password"
        type="password"
        fullWidth
        sx={{ mb: 2 }}
        onChange={(e) =>
          setForm({ ...form, password: e.target.value })
        }
      />

      <Button
        variant="contained"
        fullWidth
        onClick={handleRegister}
      >
        Register
      </Button>
    </Container>
  );
}