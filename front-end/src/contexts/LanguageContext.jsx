import React, { createContext, useContext, useState, useEffect } from 'react';
import { getParametresData, updateParametresData } from '../services/parametresService';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    const savedLanguage = localStorage.getItem('language');
    return savedLanguage === 'en' || savedLanguage === 'fr' ? savedLanguage : 'fr';
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLanguage = async () => {
      try {
        const response = await getParametresData();
        if (response.data && response.data.defaultLanguage) {
          const backendLanguage = response.data.defaultLanguage;
          if (backendLanguage !== language && (backendLanguage === 'fr' || backendLanguage === 'en')) {
            setLanguage(backendLanguage);
            localStorage.setItem('language', backendLanguage);
          }
        }
      } catch (error) {
        console.error('Error fetching language setting:', error);
        const defaultLang = 'fr';
        if (language !== defaultLang) {
          setLanguage(defaultLang);
          localStorage.setItem('language', defaultLang);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchLanguage();
  }, []);

  const changeLanguage = async (newLanguage) => {
    if (newLanguage === 'fr' || newLanguage === 'en') {
      setLanguage(newLanguage);
      localStorage.setItem('language', newLanguage);

      try {
        const result = await updateParametresData({
          defaultLanguage: newLanguage
        });

        if (!result.success && result.message === 'Error updating parameters') {
          console.warn('Language was updated locally but not saved to the server');
        }
      } catch (error) {
        console.error('Error updating language setting in backend:', error);
      }
    }
  };

  const value = {
    language,
    changeLanguage,
    loading,
    isEnglish: language === 'en',
    isFrench: language === 'fr',
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage doit être utilisé à l'intérieur d'un LanguageProvider");
  }
  return context;
};

export default LanguageContext;
