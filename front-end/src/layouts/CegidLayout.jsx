import React from 'react';
import { Box } from '@mui/material';
import CegidSidebar from '../components/CegidSidebar';
import CegidHeader from '../components/CegidHeader';
import { useAuth } from '../contexts/AuthContext';

const CegidLayout = ({ children, title }) => {
  const { currentUser } = useAuth();
  
  return (
    <Box sx={{ 
      display: 'flex', 
      minHeight: '100vh',
      backgroundColor: "#f5f7fa"
    }}>
      <CegidSidebar />
      
      <Box sx={{ 
        flexGrow: 1, 
        display: 'flex', 
        flexDirection: 'column',
        overflow: 'auto',
        ml: { xs: 0, md: '68px' }
      }}>
        <CegidHeader title={title} user={currentUser} />
        
        <Box sx={{ 
          flexGrow: 1, 
          display: 'flex', 
          flexDirection: 'column',
          overflow: 'auto',
          backgroundColor: "#f5f7fa"
        }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default CegidLayout;