const mongoose = require('mongoose');

const URL = "mongodb+srv://fares2003:Fares2003@cluster0.j95af.mongodb.net/";

const options = {
  serverSelectionTimeoutMS: 60000,
  socketTimeoutMS: 90000,
  connectTimeoutMS: 60000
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