import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  IconButton,
  Grid,
  MenuItem,
  Divider,
  Stepper,
  Step,
  StepLabel,
  FormControl,
  InputLabel,
  Select,
  Card,
  CardContent,
  OutlinedInput,
  InputAdornment,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Add as AddIcon,
  ExpandMore as ExpandMoreIcon,
  KeyboardArrowRight as KeyboardArrowRightIcon,
  Delete as DeleteIcon,
  CalendarToday as CalendarIcon,
  HelpOutline as HelpOutlineIcon,
  GridView as GridViewIcon,
  ViewList as ViewListIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import frLocale from 'date-fns/locale/fr';

const CegidFactureForm = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [date, setDate] = useState(new Date());
  const [dueDate, setDueDate] = useState(new Date());
  const [items, setItems] = useState([{ id: 1, product: '', quantity: 1, price: 0, discount: 0, amount: 0 }]);
  
  const steps = ['Créer', 'Visualiser', 'Finaliser'];
  
  const handleAddItem = () => {
    const newId = items.length > 0 ? Math.max(...items.map(item => item.id)) + 1 : 1;
    setItems([...items, { id: newId, product: '', quantity: 1, price: 0, discount: 0, amount: 0 }]);
  };
  
  const handleRemoveItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };
  
  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };
  
  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };
  
  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.price * (1 - item.discount / 100)), 0);
  };
  
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 500 }}>Créer une facture</Typography>
      
      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label, index) => (
          <Step key={label}>
            <StepLabel>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Typography 
                  component="span" 
                  sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    width: 24, 
                    height: 24, 
                    borderRadius: '50%', 
                    backgroundColor: activeStep >= index ? 'primary.main' : 'divider',
                    color: 'white',
                    mr: 1,
                    fontSize: '0.875rem'
                  }}
                >
                  {index + 1}
                </Typography>
                {label}
              </Box>
            </StepLabel>
          </Step>
        ))}
      </Stepper>
      
      <Grid container spacing={3}>
        <Grid item xs={12} md={9}>
          <Paper 
            elevation={0} 
            sx={{ 
              borderRadius: 2, 
              overflow: 'hidden',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              mb: 3
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography 
                variant="body1" 
                sx={{ 
                  position: 'absolute', 
                  top: -10, 
                  left: 15, 
                  backgroundColor: 'white', 
                  px: 1,
                  fontSize: '0.875rem',
                  color: 'text.secondary'
                }}
              >
                1
              </Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="client-label">Nom du client</InputLabel>
                    <Select
                      labelId="client-label"
                      value=""
                      label="Nom du client"
                      onChange={() => {}}
                      endAdornment={
                        <Box sx={{ mr: 2, display: 'flex' }}>
                          <Typography variant="body2" sx={{ mr: 1 }}>OU</Typography>
                          <Button 
                            startIcon={<AddIcon />} 
                            color="primary"
                            size="small"
                            sx={{ textTransform: 'none' }}
                          >
                            Nouveau client
                          </Button>
                        </Box>
                      }
                    >
                      <MenuItem value="client1">Client 1</MenuItem>
                      <MenuItem value="client2">Client 2</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Box>
          </Paper>
          
          <Paper 
            elevation={0} 
            sx={{ 
              borderRadius: 2, 
              overflow: 'hidden',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              mb: 3,
              position: 'relative'
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography 
                variant="body1" 
                sx={{ 
                  position: 'absolute', 
                  top: -10, 
                  left: 15, 
                  backgroundColor: 'white', 
                  px: 1,
                  fontSize: '0.875rem',
                  color: 'text.secondary'
                }}
              >
                2
              </Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={frLocale}>
                    <DatePicker
                      label="Date de facturation"
                      value={date}
                      onChange={(newDate) => setDate(newDate)}
                      slots={{
                        textField: (params) => (
                          <TextField 
                            {...params} 
                            size="small" 
                            fullWidth 
                            InputProps={{
                              ...params.InputProps,
                              endAdornment: (
                                <InputAdornment position="end">
                                  <CalendarIcon fontSize="small" color="action" />
                                </InputAdornment>
                              ),
                            }}
                          />
                        ),
                      }}
                    />
                  </LocalizationProvider>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    Si vous imprimez cette facture, vous ne pourrez plus saisir de factures antérieures à cette date.
                  </Typography>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={frLocale}>
                    <DatePicker
                      label="Date d'échéance/paiement"
                      value={dueDate}
                      onChange={(newDate) => setDueDate(newDate)}
                      slots={{
                        textField: (params) => (
                          <TextField 
                            {...params} 
                            size="small" 
                            fullWidth 
                            InputProps={{
                              ...params.InputProps,
                              endAdornment: (
                                <InputAdornment position="end">
                                  <CalendarIcon fontSize="small" color="action" />
                                </InputAdornment>
                              ),
                            }}
                          />
                        ),
                      }}
                    />
                  </LocalizationProvider>
                </Grid>
              </Grid>
            </Box>
          </Paper>
          
          <Paper 
            elevation={0} 
            sx={{ 
              borderRadius: 2, 
              overflow: 'hidden',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              mb: 3,
              position: 'relative'
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography 
                variant="body1" 
                sx={{ 
                  position: 'absolute', 
                  top: -10, 
                  left: 15, 
                  backgroundColor: 'white', 
                  px: 1,
                  fontSize: '0.875rem',
                  color: 'text.secondary'
                }}
              >
                3
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={7} md={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Choisir un produit ou service</InputLabel>
                      <Select
                        value=""
                        label="Choisir un produit ou service"
                        onChange={() => {}}
                      />
                    </FormControl>
                  </Grid>
                  <Grid item xs={5} md={1}>
                    <Typography variant="body2" align="center">OU</Typography>
                  </Grid>
                  <Grid item xs={12} md={5}>
                    <Button 
                      startIcon={<AddIcon />} 
                      variant="outlined" 
                      color="primary"
                      size="small"
                      sx={{ textTransform: 'none' }}
                    >
                      Nouveau
                    </Button>
                  </Grid>
                </Grid>
              </Box>
              
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                <IconButton 
                  size="small" 
                  sx={{ 
                    border: '1px solid', 
                    borderColor: 'divider', 
                    mr: 1, 
                    borderRadius: 1 
                  }}
                >
                  <GridViewIcon fontSize="small" />
                </IconButton>
                <IconButton 
                  size="small" 
                  sx={{ 
                    border: '1px solid', 
                    borderColor: 'divider',
                    borderRadius: 1 
                  }}
                >
                  <ViewListIcon fontSize="small" />
                </IconButton>
              </Box>
              
              <Box sx={{ overflowX: 'auto' }}>
                <Box sx={{ minWidth: 800, pb: 2 }}>
                  <Grid container spacing={2} sx={{ mb: 1, px: 1 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Produit ou service</Typography>
                    </Grid>
                    <Grid item xs={1.2}>
                      <Typography variant="caption" color="text.secondary">Quantité</Typography>
                    </Grid>
                    <Grid item xs={1.6}>
                      <Typography variant="caption" color="text.secondary">Prix TTC</Typography>
                    </Grid>
                    <Grid item xs={1.2}>
                      <Typography variant="caption" color="text.secondary">Remise</Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography variant="caption" color="text.secondary" align="right">Montant TTC</Typography>
                    </Grid>
                  </Grid>
                  
                  {items.map((item) => (
                    <Box 
                      key={item.id} 
                      sx={{ 
                        p: 2, 
                        border: '1px solid', 
                        borderColor: 'divider', 
                        borderRadius: 1,
                        mb: 1
                      }}
                    >
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={6}>
                          <FormControl fullWidth size="small">
                            <Select
                              value={item.product}
                              displayEmpty
                              onChange={() => {}}
                            >
                              <MenuItem value="">
                                <Typography variant="body2" color="text.secondary">Sélectionner un produit</Typography>
                              </MenuItem>
                            </Select>
                          </FormControl>
                        </Grid>
                        <Grid item xs={1.2}>
                          <TextField 
                            size="small" 
                            type="number" 
                            value={item.quantity} 
                            onChange={() => {}} 
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={1.6}>
                          <TextField 
                            size="small" 
                            type="number" 
                            value={item.price} 
                            onChange={() => {}} 
                            InputProps={{
                              endAdornment: <InputAdornment position="end">€</InputAdornment>,
                            }}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={1.2}>
                          <TextField 
                            size="small" 
                            type="number" 
                            value={item.discount} 
                            onChange={() => {}} 
                            InputProps={{
                              endAdornment: <InputAdornment position="end">%</InputAdornment>,
                            }}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={1.5}>
                          <Typography variant="body2" align="right">
                            {(item.quantity * item.price * (1 - item.discount / 100)).toFixed(2)} €
                          </Typography>
                        </Grid>
                        <Grid item xs={0.5} align="right">
                          <IconButton 
                            size="small" 
                            onClick={() => handleRemoveItem(item.id)}
                            sx={{ color: 'text.secondary' }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Grid>
                      </Grid>
                    </Box>
                  ))}
                  
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                    <Button 
                      startIcon={<AddIcon />} 
                      variant="outlined" 
                      color="primary"
                      onClick={handleAddItem}
                      sx={{ textTransform: 'none' }}
                    >
                      Ajouter une remise globale
                    </Button>
                  </Box>
                </Box>
              </Box>
              
              <Box sx={{ mt: 4 }}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">HT Produits</Typography>
                  </Grid>
                  <Grid item xs={6} align="right">
                    <Typography variant="body2">{(calculateTotal() / 1.2).toFixed(2)} €</Typography>
                  </Grid>
                  
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Taxes & Frais</Typography>
                  </Grid>
                  <Grid item xs={6} align="right">
                    <Typography variant="body2">{(calculateTotal() * 0.2).toFixed(2)} €</Typography>
                  </Grid>
                  
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Total TVA</Typography>
                  </Grid>
                  <Grid item xs={6} align="right">
                    <Typography variant="body2">{(calculateTotal() * 0.2).toFixed(2)} €</Typography>
                  </Grid>
                  
                  <Grid item xs={6} sx={{ mt: 2 }}>
                    <Typography variant="subtitle1" fontWeight={600}>Total TTC</Typography>
                  </Grid>
                  <Grid item xs={6} align="right" sx={{ mt: 2 }}>
                    <TextField 
                      size="small"
                      value={calculateTotal().toFixed(2) + " €"}
                      variant="outlined"
                      sx={{ 
                        '& .MuiOutlinedInput-root': {
                          '& fieldset': {
                            borderColor: 'primary.main',
                          },
                        },
                        width: 150
                      }}
                    />
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary">
                      Marge : 0.00 % · 0.00 € · Coefficient : 0.00
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Box>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Box sx={{ position: 'sticky', top: 24 }}>
            <Accordion defaultExpanded elevation={0} sx={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderRadius: 2, mb: 2, overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2">Financement de factures</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2" color="text.secondary">
                  Options de financement pour cette facture.
                </Typography>
              </AccordionDetails>
            </Accordion>
            
            <Accordion defaultExpanded elevation={0} sx={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderRadius: 2, mb: 2, overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2">Facturation et taxes</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2" color="text.secondary">
                  Options de facturation et paramètres de taxes.
                </Typography>
              </AccordionDetails>
            </Accordion>
            
            <Accordion elevation={0} sx={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderRadius: 2, mb: 2, overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2">Infos. complémentaires</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2" color="text.secondary">
                  Informations supplémentaires à inclure sur la facture.
                </Typography>
              </AccordionDetails>
            </Accordion>
            
            <Accordion elevation={0} sx={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderRadius: 2, mb: 2, overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle2">Note interne</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2" color="text.secondary">
                  Notes internes (non visibles sur la facture).
                </Typography>
              </AccordionDetails>
            </Accordion>
          </Box>
        </Grid>
      </Grid>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 4 }}>
        {activeStep > 0 && (
          <Button onClick={handleBack} sx={{ mr: 1, textTransform: 'none' }}>
            Précédent
          </Button>
        )}
        <Button
          variant="contained"
          color="primary"
          endIcon={<KeyboardArrowRightIcon />}
          onClick={handleNext}
          disabled={activeStep === steps.length - 1}
          sx={{ textTransform: 'none' }}
        >
          {activeStep === steps.length - 1 ? 'Terminer' : 'Suivant'}
        </Button>
      </Box>
    </Box>
  );
};

export default CegidFactureForm;