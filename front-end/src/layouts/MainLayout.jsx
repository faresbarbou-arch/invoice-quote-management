import React from 'react';
import { Box } from '@mui/material';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import { useAuth } from '../contexts/AuthContext';

const MainLayout = ({ children, darkMode, toggleDarkMode }) => {
  const { currentUser } = useAuth();
  
  return (
    <Box sx={{ 
      display: 'flex', 
      minHeight: '100vh',
      backgroundColor: (theme) => theme.palette.background.default
    }}>
      <Sidebar darkMode={darkMode} />
      <Box sx={{ 
        flexGrow: 1, 
        display: 'flex', 
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        <TopBar 
          title="Dashboard" 
          darkMode={darkMode} 
          toggleDarkMode={toggleDarkMode} 
          user={currentUser}
        />
        <Box sx={{ 
          flexGrow: 1, 
          p: 3, 
          overflow: 'auto',
          backgroundColor: (theme) => theme.palette.background.default
        }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default MainLayout;
