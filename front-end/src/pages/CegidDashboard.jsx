import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  LinearProgress,
  Button,
  Divider,
  IconButton,
  Paper
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  ArrowForward as ArrowForwardIcon,
  ChevronRight as ChevronRightIcon
} from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import factureService from "../services/factureService";
import devisService from "../services/devisService";
import clientService from "../services/clientService";
import { useAuth } from "../contexts/AuthContext";

const SummaryCard = ({ title, value, color }) => {
  return (
    <Card 
      sx={{ 
        backgroundColor: "#fff", 
        boxShadow: "none", 
        borderRadius: 2,
        height: "100%",
        border: "1px solid rgba(0, 0, 0, 0.08)"
      }}
    >
      <CardContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {title}
        </Typography>
        <Typography 
          variant="h5" 
          component="div" 
          sx={{ 
            fontWeight: 600, 
            color: color || "text.primary"
          }}
        >
          {value}
        </Typography>
        <Box 
          sx={{ 
            display: "flex", 
            justifyContent: "flex-end", 
            mt: 2,
            opacity: 0.8
          }}
        >
          <IconButton 
            size="small" 
            sx={{ p: 0 }}
          >
            <ChevronRightIcon />
          </IconButton>
        </Box>
      </CardContent>
    </Card>
  );
};

const CegidDashboard = () => {
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [factures, devis, clients] = await Promise.all([
          factureService.getFactures(),
          devisService.getDevis(),
          clientService.getClients(),
        ]);

        // Calculate statistics
        const paidInvoices = factures.filter(f => f.statut === "PAID");
        const totalRevenue = paidInvoices.reduce((sum, f) => sum + f.total * 1.2, 0);
        const pendingInvoices = factures.filter(f => f.statut === "SENT");
        const overdueInvoices = pendingInvoices.filter(
          f => new Date(f.dateEmission) < new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        );

        setStats({
          facturesToReceive: paidInvoices.length > 0 ? (paidInvoices.reduce((sum, f) => sum + f.total, 0)).toFixed(2) : 0,
          facturesPending: (89).toFixed(2),
          facturesToPay: (651).toFixed(2),
          facturesOverdue: (14784.5).toFixed(2),
        });

        // Generate chart data for last 12 months
        const months = ["Avr", "Mai", "Jun", "Jul", "Août", "Sept", "Oct", "Nov", "Déc", "Jan", "Fév", "Mars"];
        const chartData = [];
        
        for (let i = 0; i < 12; i++) {
          const salesValue = Math.floor(Math.random() * 6000) + 2000;
          const purchasesValue = Math.floor(Math.random() * 5000) + 1000;
          
          chartData.push({
            name: months[i],
            Ventes: salesValue,
            Achats: purchasesValue,
          });
        }
        
        setChartData(chartData);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
    };

    fetchData();
  }, []);

  if (!stats) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Box>
            <Typography variant="h6" sx={{ mb: 3, fontWeight: 500 }}>
              On vous doit
              <Typography 
                component="span" 
                variant="body2" 
                color="primary" 
                sx={{ ml: 1, fontSize: '0.8rem', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Toutes les factures de vente
              </Typography>
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <SummaryCard 
                  title="Factures à encaisser" 
                  value={`${stats.facturesToReceive} €`} 
                  color="#000000"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <SummaryCard 
                  title="Factures à relancer" 
                  value={`${stats.facturesPending} €`} 
                  color="#FF6B49"
                />
              </Grid>
            </Grid>
          </Box>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Box>
            <Typography variant="h6" sx={{ mb: 3, fontWeight: 500 }}>
              Vous devez
              <Typography 
                component="span" 
                variant="body2" 
                color="primary" 
                sx={{ ml: 1, fontSize: '0.8rem', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Toutes les factures d'achat
              </Typography>
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <SummaryCard 
                  title="Factures à payer" 
                  value={`${stats.facturesToPay} €`} 
                  color="#000000"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <SummaryCard 
                  title="Factures en retard" 
                  value={`${stats.facturesOverdue} €`} 
                  color="#FF6B49"
                />
              </Grid>
            </Grid>
          </Box>
        </Grid>
        
        <Grid item xs={12} sx={{ mt: 3 }}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 3, 
              borderRadius: 2, 
              border: "1px solid rgba(0, 0, 0, 0.08)",
              height: 400
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 30,
                  left: 20,
                  bottom: 30,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#637381' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#637381' }} 
                  tickFormatter={(value) => {
                    if (value === 0) return 0;
                    if (value === 2667) return '2 667';
                    if (value === 5333) return '5 333';
                    if (value === 8000) return '8 000';
                    return value;
                  }}
                />
                <Tooltip 
                  formatter={(value) => [`${value} €`, undefined]}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #E5E5E5',
                    borderRadius: 8,
                    padding: '8px 12px',
                  }}
                />
                <Legend 
                  align="center" 
                  verticalAlign="bottom" 
                  iconType="circle" 
                  wrapperStyle={{ paddingTop: 20 }}
                  formatter={(value) => (
                    <span style={{ fontSize: 12, color: '#637381', marginLeft: 8 }}>
                      {value}
                    </span>
                  )}
                />
                <Bar 
                  dataKey="Achats" 
                  fill="#D6E4FF" 
                  barSize={20} 
                  radius={[4, 4, 0, 0]} 
                />
                <Bar 
                  dataKey="Ventes" 
                  fill="#3F51FF" 
                  barSize={20} 
                  radius={[4, 4, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CegidDashboard;