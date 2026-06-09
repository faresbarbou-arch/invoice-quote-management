import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  useTheme,
  Divider,
  Badge,
} from "@mui/material";
import {
  Search as SearchIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  Add as AddIcon,
  FilterList as FilterListIcon,
  Notifications as NotificationsIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const CegidHeader = ({ title }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);
  const [newDocumentAnchorEl, setNewDocumentAnchorEl] = useState(null);

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleNewDocumentOpen = (event) => {
    setNewDocumentAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNewDocumentClose = () => {
    setNewDocumentAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
    handleMenuClose();
  };

  const handleProfileClick = () => {
    navigate("/profile");
    handleMenuClose();
  };

  const handleSettingsClick = () => {
    navigate("/parametres");
    handleMenuClose();
  };

  const handleNewInvoice = () => {
    navigate("/factures/new");
    handleNewDocumentClose();
  };

  const handleNewQuote = () => {
    navigate("/devis/new");
    handleNewDocumentClose();
  };

  const getUserInitials = () => {
    if (!currentUser || !currentUser.name) return "U";
    return currentUser.name.charAt(0).toUpperCase();
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: theme.palette.background.default,
        color: theme.palette.text.primary,
        borderBottom: `1px solid ${theme.palette.divider}`,
        zIndex: theme.zIndex.drawer - 1,
      }}
    >
      <Toolbar sx={{ height: 64, px: 3 }}>
        <Box 
          sx={{ 
            display: "flex", 
            alignItems: "center", 
            width: "100%",
            justifyContent: "space-between" 
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Typography
              variant="h6"
              noWrap
              component="div"
              sx={{ 
                fontWeight: 500, 
                color: theme.palette.text.primary,
                display: { xs: "none", sm: "block" },
                mr: 4,
              }}
            >
              {title}
            </Typography>
            
            <Box sx={{ display: { xs: "none", md: "block" } }}>
              <Button
                variant="contained"
                color="primary"
                disableElevation
                startIcon={<AddIcon />}
                endIcon={<KeyboardArrowDownIcon />}
                onClick={handleNewDocumentOpen}
                sx={{ borderRadius: 2, textTransform: "none" }}
              >
                Nouvelle facture de vente
              </Button>
              <Menu
                anchorEl={newDocumentAnchorEl}
                open={Boolean(newDocumentAnchorEl)}
                onClose={handleNewDocumentClose}
                PaperProps={{
                  elevation: 1,
                  sx: {
                    borderRadius: 2,
                    minWidth: 200,
                  },
                }}
              >
                <MenuItem
                  onClick={handleNewInvoice}
                  sx={{ py: 1.5 }}
                >
                  <ListItemText primary="Nouvelle facture" />
                </MenuItem>
                <MenuItem
                  onClick={handleNewQuote}
                  sx={{ py: 1.5 }}
                >
                  <ListItemText primary="Nouveau devis" />
                </MenuItem>
              </Menu>
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center" }}>
            <TextField
              size="small"
              placeholder="Rechercher..."
              variant="outlined"
              sx={{
                mr: 2,
                width: { xs: 120, sm: 200 },
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  backgroundColor: theme.palette.background.paper,
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />

            <IconButton
              size="large"
              color="inherit"
              sx={{ mr: 1 }}
            >
              <Badge badgeContent={3} color="error">
                <NotificationsIcon />
              </Badge>
            </IconButton>

            <Box 
              sx={{ 
                display: "flex", 
                alignItems: "center", 
                cursor: "pointer",
                ml: 2,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 2,
                py: 0.5,
                px: 1,
              }}
              onClick={handleProfileMenuOpen}
            >
              <Avatar 
                sx={{ 
                  width: 32, 
                  height: 32, 
                  bgcolor: theme.palette.primary.main,
                  mr: 1,
                }}
              >
                {getUserInitials()}
              </Avatar>
              <Typography 
                variant="body2" 
                sx={{ 
                  fontWeight: 500, 
                  display: { xs: "none", sm: "block" },
                  mr: 0.5 
                }}
              >
                {currentUser?.name || 'Utilisateur'}
              </Typography>
              <KeyboardArrowDownIcon fontSize="small" />
            </Box>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              PaperProps={{
                elevation: 1,
                sx: {
                  minWidth: 200,
                  borderRadius: 2,
                },
              }}
            >
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {currentUser?.name || 'Utilisateur'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {currentUser?.email || 'user@example.com'}
                </Typography>
              </Box>
              <Divider />
              <MenuItem onClick={handleProfileClick} sx={{ py: 1.5 }}>
                <ListItemIcon>
                  <PersonIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Mon profil" />
              </MenuItem>
              <MenuItem onClick={handleSettingsClick} sx={{ py: 1.5 }}>
                <ListItemIcon>
                  <SettingsIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Paramètres" />
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ py: 1.5 }}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Déconnexion" />
              </MenuItem>
            </Menu>
          </Box>
        </Box>
      </Toolbar>
      
      {title === "Tableau de bord" && (
        <Box 
          sx={{ 
            px: 3, 
            py: 2, 
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: `1px solid ${theme.palette.divider}`,
            backgroundColor: theme.palette.background.paper,
          }}
        >
          <Chip
            label="Nouveau"
            color="secondary"
            size="small"
            sx={{ 
              backgroundColor: "#FFE8E1", 
              color: "#FF6B49",
              fontWeight: 600,
              px: 1
            }}
          />
          
          <Box>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FilterListIcon />}
              sx={{ 
                mr: 2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 500
              }}
            >
              12 derniers mois
            </Button>
          </Box>
        </Box>
      )}
    </AppBar>
  );
};

export default CegidHeader;