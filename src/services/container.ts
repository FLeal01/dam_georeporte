import { createContext, useContext } from 'react';
import { peripherals } from './PeripheralsService';

// Inyección de dependencias: la interfaz pide servicios y en pruebas se pueden reemplazar
export const ServicesContext = createContext({ peripherals });
export const useServices = () => useContext(ServicesContext);
