import React from 'react';
import { 
  Container, 
  Grid, 
  Paper, 
  Typography, 
  Tabs, 
  Tab, 
  Box
} from '@mui/material';
import EntrepriseProfile from '../components/EntrepriseProfile';
import TemplateManager from '../components/TemplateManager';

/**
 * Page de paramètres de l'application
 * Inclut:
 * - Profil d'entreprise
 * - Gestion des templates
 */
const SettingsPage = () => {
  const [tabValue, setTabValue] = React.useState(0);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h4" component="h1" gutterBottom>
              Paramètres
            </Typography>
            
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
              <Tabs 
                value={tabValue} 
                onChange={handleTabChange} 
                aria-label="settings tabs"
              >
                <Tab label="Profil d'entreprise" />
                <Tab label="Templates de documents" />
              </Tabs>
            </Box>
            
            <Box role="tabpanel" hidden={tabValue !== 0} id="tabpanel-0">
              {tabValue === 0 && <EntrepriseProfile />}
            </Box>
            
            <Box role="tabpanel" hidden={tabValue !== 1} id="tabpanel-1">
              {tabValue === 1 && <TemplateManager />}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default SettingsPage;