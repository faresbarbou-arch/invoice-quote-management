const mongoose = require('mongoose');

const URL = "mongodb+srv://Gestion:Wajdi2025@cluster0.di6y2.mongodb.net/";

const options = {
  serverSelectionTimeoutMS: 60000, // 60 secondes
  socketTimeoutMS: 90000, // 90 secondes
  connectTimeoutMS: 60000 // 60 secondes
};

mongoose.connect(URL, options)
  .then(() => {
    console.log("Connexion à MongoDB établie avec succès");
  })
  .catch((err) => {
    console.error("Erreur de connexion à MongoDB:", err);
  });

mongoose.connection.on('connected', () => {
  console.log('Mongoose connecté à MongoDB');
});