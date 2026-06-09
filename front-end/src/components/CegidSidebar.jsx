import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Typography,
  Tooltip,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  BarChart as BarChartIcon,
  Receipt as ReceiptIcon,
  People as PeopleIcon,
  Inventory as InventoryIcon,
  Settings as SettingsIcon,
  Menu as MenuIcon,
  HomeOutlined as HomeIcon,
  AssignmentOutlined as AssignmentIcon,
  DescriptionOutlined as DescriptionIcon,
  AccountBalanceWalletOutlined as WalletIcon,
  CalculateOutlined as CalculateIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";

const drawerWidth = 68;

const StyledDrawer = styled(Drawer)(({ theme }) => ({
  width: drawerWidth,
  flexShrink: 0,
  "& .MuiDrawer-paper": {
    width: drawerWidth,
    boxSizing: "border-box",
    backgroundColor: "#ffffff",
    color: theme.palette.text.primary,
    borderRight: "none",
    boxShadow: "none",
    zIndex: theme.zIndex.appBar - 1,
  },
}));

const StyledListItemButton = styled(ListItemButton)(({ theme, active }) => ({
  margin: "4px 12px",
  padding: "12px 0",
  borderRadius: 8,
  minHeight: 44,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  color: active ? theme.palette.primary.main : theme.palette.text.secondary,
  backgroundColor: active ? "rgba(63, 81, 255, 0.08)" : "transparent",
  "&:hover": {
    backgroundColor: "rgba(0, 0, 0, 0.04)",
    color: theme.palette.primary.main,
  },
}));

const StyledListItemIcon = styled(ListItemIcon)(({ theme, active }) => ({
  minWidth: "auto",
  color: "inherit",
  marginBottom: 4,
  justifyContent: "center",
}));

const CegidSidebar = ({ darkMode }) => {
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const menuItems = [
    {
      text: "Dashboard",
      icon: <BarChartIcon />,
      path: "/",
      active: isActive("/"),
    },
    {
      text: "Ventes",
      icon: <ReceiptIcon />,
      path: "/factures",
      active: isActive("/factures") || isActive("/devis"),
    },
    {
      text: "Clients",
      icon: <PeopleIcon />,
      path: "/clients",
      active: isActive("/clients"),
    },
    {
      text: "Produits",
      icon: <InventoryIcon />,
      path: "/produits",
      active: isActive("/produits"),
    },
    {
      text: "Entreprise",
      icon: <HomeIcon />,
      path: "/entreprise",
      active: isActive("/entreprise"),
    },
    {
      text: "Paramètres",
      icon: <SettingsIcon />,
      path: "/parametres",
      active: isActive("/parametres"),
    },
  ];

  const drawer = (
    <>
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <List sx={{ p: 1, pt: 2 }}>
          <ListItem sx={{ justifyContent: "center", mb: 2 }}>
            <Box
              component="img"
              src="https://www.cegid.com/wp-content/themes/cegid/assets/img/logo-cegid.svg"
              alt="Cegid Logo"
              sx={{ height: 24 }}
            />
          </ListItem>

          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding sx={{ display: "block", mb: 1 }}>
              <Tooltip title={item.text} placement="right">
                <StyledListItemButton
                  component={Link}
                  to={item.path}
                  active={item.active ? 1 : 0}
                >
                  <StyledListItemIcon active={item.active ? 1 : 0}>
                    {item.icon}
                  </StyledListItemIcon>
                  <Typography
                    variant="caption"
                    sx={{ fontSize: "0.65rem", fontWeight: item.active ? 600 : 400 }}
                  >
                    {item.text}
                  </Typography>
                </StyledListItemButton>
              </Tooltip>
            </ListItem>
          ))}
        </List>
      </Box>
    </>
  );

  return (
    <>
      {isMobile ? (
        <>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{
              position: "fixed",
              top: 12,
              left: 12,
              zIndex: 1300,
              backgroundColor: theme.palette.background.paper,
              boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
              display: { md: "none" },
            }}
          >
            <MenuIcon />
          </IconButton>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            ModalProps={{
              keepMounted: true,
            }}
            sx={{
              display: { xs: "block", md: "none" },
              "& .MuiDrawer-paper": {
                width: drawerWidth,
                backgroundColor: "#ffffff",
              },
            }}
          >
            {drawer}
          </Drawer>
        </>
      ) : (
        <StyledDrawer variant="permanent">{drawer}</StyledDrawer>
      )}
    </>
  );
};

export default CegidSidebar;