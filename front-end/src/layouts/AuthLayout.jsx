import React from 'react';
import { Box } from '@mui/material';

const AuthLayout = ({ children }) => {
  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f7fa'
    }}>
      {children}
    </Box>
  );
};

export default AuthLayout;
