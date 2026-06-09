"use client"
import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { useEffect, useState } from "react"
import authService from "../services/authService"

/**
 * Get the authentication token from localStorage
 * @returns {string|null} The authentication token or null if not found
 */
export const getAuthToken = () => {
  return localStorage.getItem("token");
}

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  const [verifying, setVerifying] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)

  useEffect(() => {
    const verifyAuthentication = async () => {
      setVerifying(true)
      try {
        const token = localStorage.getItem("token")
        const userStr = localStorage.getItem("user")

        if (token && userStr) {
          const isValid = await authService.verifyToken()
          setAuthenticated(isValid)
        } else {
          setAuthenticated(false)
        }
      } catch (error) {
        console.error("Erreur lors de la vérification du token:", error)
        setAuthenticated(false)
      } finally {
        setVerifying(false)
      }
    }

    verifyAuthentication()
  }, [])

  if (loading || verifying) {
    return <div>Chargement...</div>
  }

  if (!isAuthenticated && !authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export const hasRole = (user, roles = []) => {
  if (!user || !user.role) return false

  if (typeof roles === "string") {
    roles = [roles]
  }

  return roles.includes(user.role)
}

export const RoleBasedRoute = ({ children, roles }) => {
  const { currentUser, isAuthenticated, loading } = useAuth()
  const location = useLocation()
  const [verifying, setVerifying] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)

  useEffect(() => {
    const verifyAuthentication = async () => {
      setVerifying(true)
      try {
        const token = localStorage.getItem("token")
        const userStr = localStorage.getItem("user")

        if (token && userStr) {
          const isValid = await authService.verifyToken()
          setAuthenticated(isValid)
        } else {
          setAuthenticated(false)
        }
      } catch (error) {
        console.error("Erreur lors de la vérification du token:", error)
        setAuthenticated(false)
      } finally {
        setVerifying(false)
      }
    }

    verifyAuthentication()
  }, [])

  if (loading || verifying) {
    return <div>Chargement...</div>
  }

  if (!isAuthenticated && !authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!hasRole(currentUser, roles)) {
    if (currentUser && currentUser.role) {
      if (currentUser.role === 'ADMIN') {
        return <Navigate to="/admin/analytics" replace />
      } else if (currentUser.role === 'RESPONSABLE') {
        return <Navigate to="/responsable/analytics" replace />
      } else if (currentUser.role === 'VENDEUR') {
        return <Navigate to="/vendeur/analytics" replace />
      } else if (currentUser.role === 'CLIENT') {
        return <Navigate to="/client/dashboard" replace />
      }
    }
    return <Navigate to="/" replace />
  }

  return children
}