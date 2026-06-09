const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const moment = require('moment');

const User = require('../models/UserModel');
const Facture = require('../models/FactureModel');
const Client = require('../models/ClientModel');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

const getDateRange = (period, targetDate = new Date()) => {
  const endDate = new Date(targetDate);
  let startDate = new Date(targetDate);

  switch (period) {
    case 'weekly':
      startDate.setDate(endDate.getDate() - 7);
      break;
    case 'monthly':
      startDate.setMonth(endDate.getMonth() - 1);
      break;
    case 'quarterly':
      startDate.setMonth(endDate.getMonth() - 3);
      break;
    case 'yearly':
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    case 'all-time':
      startDate = new Date(2018, 0, 1); // Default to 2018
      endDate.setFullYear(2025, 11, 31); // Default to end of 2025
      break;
    default:
      startDate.setMonth(endDate.getMonth() - 1); // Default to monthly
  }

  return { startDate, endDate };
};

router.get('/user-metrics/by-role', verifyToken, isAdmin, async (req, res) => {
  try {
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          role: '$_id',
          count: 1,
          _id: 0
        }
      }
    ]);

    const formattedData = usersByRole.map(item => {
      let name, color;

      switch (item.role) {
        case 'VENDEUR':
          name = 'Vendeurs';
          color = '#4CAF50'; // Green
          break;
        case 'RESPONSABLE': // Changed from 'ENTREPRISE' to 'RESPONSABLE'
          name = 'Entreprises';
          color = '#2196F3'; // Blue
          break;
        case 'ADMIN':
          name = 'Administrateurs';
          color = '#FF9800'; // Orange
          break;
        default:
          name = item.role;
          color = '#9E9E9E'; // Grey
      }

      return {
        name,
        value: item.count,
        color
      };
    });

    const chartData = formattedData.filter(item => item.name !== 'Administrateurs');

    const totalUsers = chartData.reduce((sum, item) => sum + item.value, 0);

    res.status(200).json({
      chartData,
      totalUsers
    });
  } catch (error) {
    console.error('Error fetching users by role:', error);
    res.status(500).json({
      error: 'Error fetching users by role',
      message: error.message
    });
  }
});

router.get('/user-metrics/top-vendors', verifyToken, async (req, res) => {
  try {
    const { limit = 10, period = 'all-time' } = req.query;

    const { startDate, endDate } = getDateRange(period);

    const vendors = await User.find({ role: 'VENDEUR' }).select('_id nom prenom email');

    const vendorPerformance = await Promise.all(
      vendors.map(async (vendor) => {
        const invoiceCount = await Facture.countDocuments({
          vendeurId: vendor._id,
          dateEmission: { $gte: startDate, $lte: endDate }
        });

        const invoices = await Facture.find({
          vendeurId: vendor._id,
          dateEmission: { $gte: startDate, $lte: endDate }
        });

        const revenue = invoices.reduce((total, invoice) => {
          return total + (invoice.montantTotal || 0);
        }, 0);

        const clientCount = await Client.countDocuments({
          vendeurId: vendor._id,
          createdAt: { $lte: endDate }
        });

        const vendorName = vendor.prenom ? `${vendor.prenom} ${vendor.nom}` : vendor.nom;

        return {
          id: vendor._id,
          name: vendorName,
          email: vendor.email,
          revenue: revenue,
          invoices: invoiceCount,
          clients: clientCount
        };
      })
    );

    const sortedVendors = vendorPerformance
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, parseInt(limit));

    res.status(200).json(sortedVendors);
  } catch (error) {
    console.error('Error fetching top vendors:', error);
    res.status(500).json({
      error: 'Error fetching top vendors',
      message: error.message
    });
  }
});

router.get('/user-metrics/client-growth', verifyToken, isAdmin, async (req, res) => {
  try {
    const { months = 12 } = req.query;

    const currentDate = new Date();

    const monthNames = [];
    const growthData = [];

    for (let i = months - 1; i >= 0; i--) {
      const targetDate = new Date(currentDate);
      targetDate.setMonth(currentDate.getMonth() - i);

      const monthStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
      const monthEnd = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);

      const monthName = moment(targetDate).locale('fr').format('MMM');
      monthNames.push(monthName);

      const newClientsCount = await Client.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd }
      });

      const totalClientsCount = await Client.countDocuments({
        createdAt: { $lte: monthEnd }
      });

      growthData.push({
        month: monthName,
        newClients: newClientsCount,
        totalClients: totalClientsCount
      });
    }

    res.status(200).json(growthData);
  } catch (error) {
    console.error('Error fetching client growth:', error);
    res.status(500).json({
      error: 'Error fetching client growth',
      message: error.message
    });
  }
});

router.get('/user-metrics/admin-stats', verifyToken, isAdmin, async (req, res) => {
  try {
    const activeUsers = await User.countDocuments({
      role: { $in: ['VENDEUR', 'RESPONSABLE'] } // Changed from 'ENTREPRISE' to 'RESPONSABLE'
    });

    const vendeurCount = await User.countDocuments({ role: 'VENDEUR' });
    const entrepriseCount = await User.countDocuments({ role: 'RESPONSABLE' }); // Changed from 'ENTREPRISE' to 'RESPONSABLE'
    const adminCount = await User.countDocuments({ role: 'ADMIN' });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentConnections = await User.countDocuments({
      $or: [
        { dateCreation: { $gte: thirtyDaysAgo } },
        { lastLogin: { $gte: thirtyDaysAgo } } // If you have a lastLogin field
      ],
      role: { $in: ['VENDEUR', 'RESPONSABLE'] } // Changed from 'ENTREPRISE' to 'RESPONSABLE'
    });

    let conversionRate = 0;
    let conversionTrend = 0;

    try {
      const Facture = require('../models/FactureModel');
      const Devis = require('../models/DevisModel');

      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const currentPeriodQuotes = await Devis.countDocuments({
        dateEmission: { $gte: threeMonthsAgo }
      });

      const currentPeriodConvertedQuotes = await Devis.countDocuments({
        dateEmission: { $gte: threeMonthsAgo },
        statut: 'ACCEPTED' // Assuming 'ACCEPTED' status means converted
      });

      const previousPeriodQuotes = await Devis.countDocuments({
        dateEmission: { $gte: sixMonthsAgo, $lt: threeMonthsAgo }
      });

      const previousPeriodConvertedQuotes = await Devis.countDocuments({
        dateEmission: { $gte: sixMonthsAgo, $lt: threeMonthsAgo },
        statut: 'ACCEPTED'
      });

      const currentRate = currentPeriodQuotes > 0
        ? (currentPeriodConvertedQuotes / currentPeriodQuotes) * 100
        : 0;

      const previousRate = previousPeriodQuotes > 0
        ? (previousPeriodConvertedQuotes / previousPeriodQuotes) * 100
        : 0;

      conversionTrend = previousRate > 0
        ? ((currentRate - previousRate) / previousRate) * 100
        : 0;

      conversionRate = Math.round(currentRate);
      conversionTrend = Math.round(conversionTrend);
    } catch (error) {
      console.log('Error calculating conversion rate:', error.message);
    }

    const clients = await Client.countDocuments();

    const newClients = await Client.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    let clientDistribution = [];

    try {
      const vendors = await User.find({ role: 'VENDEUR' }).select('_id nom');

      const vendorClientCounts = await Promise.all(
        vendors.map(async (vendor) => {
          const clientCount = await Client.countDocuments({ vendeurId: vendor._id });

          return {
            id: vendor._id,
            name: vendor.nom,
            clientCount
          };
        })
      );

      clientDistribution = vendorClientCounts.sort((a, b) => b.clientCount - a.clientCount);

      const totalClients = clientDistribution.reduce((sum, vendor) => sum + vendor.clientCount, 0);

      clientDistribution = clientDistribution.map(vendor => ({
        ...vendor,
        percentage: totalClients > 0 ? Math.round((vendor.clientCount / totalClients) * 100) : 0
      }));

    } catch (error) {
      console.log('Error calculating client distribution:', error.message);
    }

    const stats = {
      activeUsers,
      recentConnections,
      conversionRate,
      conversionTrend,
      clients,
      newClients,
      clientDistribution,
      usersByRole: {
        admin: adminCount,
        vendeur: vendeurCount,
        entreprise: entrepriseCount
      }
    };

    res.status(200).json(stats);
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      error: 'Error fetching admin stats',
      message: error.message
    });
  }
});

module.exports = router;
