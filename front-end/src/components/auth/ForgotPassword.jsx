"use client"

import { useState } from "react"
import { Link } from "react-router-dom"
import { Box, Typography, TextField, Button, Paper, Grid, CircularProgress, InputAdornment } from "@mui/material"
import authService from "../../services/authService"

const ForgotPassword = () => {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!email) {
      setError("Veuillez entrer votre adresse email")
      return
    }

    setLoading(true)
    try {
      await authService.forgotPassword(email)
      setSuccess(true)
      setError("")
    } catch (err) {
      setError(err.message || "Une erreur est survenue")
      setSuccess(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Grid container sx={{ height: "100vh" }}>
      {/* Left panel with blue gradient */}
      <Grid
        item
        xs={false}
        sm={4}
        md={6}
        sx={{
          background: "linear-gradient(135deg, #0078d4 0%, #005ea6 100%)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          color: "white",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative circles */}
        <Box
          sx={{
            position: "absolute",
            bottom: "-20%",
            right: "-10%",
            width: "60%",
            height: "60%",
            borderRadius: "50%",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            top: "10%",
            left: "-5%",
            width: "30%",
            height: "30%",
            borderRadius: "50%",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
          }}
        />

        {/* Content */}
        <Box sx={{ zIndex: 1, textAlign: "center", p: 4, maxWidth: "600px" }}>
          <Typography variant="h2" component="h1" sx={{ fontWeight: 700, mb: 2 }}>
            WELCOME
          </Typography>
          <Typography variant="h5" component="h2" sx={{ mb: 3 }}>
            YOUR HEADLINE NAME
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed diam nonummy nibh euismod tincidunt ut laoreet
            dolore magna aliquam erat volutpat. Ut wisi enim ad minim veniam quis nostrud exerci tation.
          </Typography>
        </Box>
      </Grid>

      {/* Right panel with forgot password form */}
      <Grid
        item
        xs={12}
        sm={8}
        md={6}
        component={Paper}
        elevation={0}
        square
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: { xs: 2, sm: 4, md: 8 },
          backgroundColor: "white",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            maxWidth: "450px",
            mx: "auto",
          }}
        >
          <Typography variant="h3" component="h1" sx={{ mb: 1, fontWeight: 600 }}>
            Forgot Password
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Enter your email address and we'll send you a link to reset your password
          </Typography>

          {error && (
            <Typography variant="body2" color="error" sx={{ mb: 2 }}>
              {error}
            </Typography>
          )}

          {success ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="h6" sx={{ color: "success.main", mb: 2 }}>
                Reset Link Sent!
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                We have sent a password reset link to <strong>{email}</strong>. Please check your email and follow the
                instructions.
              </Typography>
              <Button
                variant="contained"
                component={Link}
                to="/login"
                sx={{
                  py: 1.5,
                  backgroundColor: "#005ea6",
                  "&:hover": {
                    backgroundColor: "#0078d4",
                  },
                  borderRadius: 1,
                }}
              >
                Back to Login
              </Button>
            </Box>
          ) : (
            <form onSubmit={handleSubmit}>
              <TextField
                margin="normal"
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Box
                        component="span"
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          backgroundColor: "#f0f0f0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Typography variant="body2">✉️</Typography>
                      </Box>
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2 }}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{
                  py: 1.5,
                  backgroundColor: "#005ea6",
                  "&:hover": {
                    backgroundColor: "#0078d4",
                  },
                  mb: 2,
                  borderRadius: 1,
                }}
                disabled={loading}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : "Reset Password"}
              </Button>

              <Box sx={{ textAlign: "center" }}>
                <Typography variant="body2" color="text.secondary">
                  Remembered your password?{" "}
                  <Link to="/login" style={{ textDecoration: "none" }}>
                    <Typography variant="body2" color="primary" component="span">
                      Back to Login
                    </Typography>
                  </Link>
                </Typography>
              </Box>
            </form>
          )}
        </Box>
      </Grid>
    </Grid>
  )
}

export default ForgotPassword

