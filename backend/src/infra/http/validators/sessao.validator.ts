import { check, query } from 'express-validator'; 

export const createNewSessaoValidator = [ 
    //check('codigoSessao').notEmpty().withMessage('codigoSessao is required'), 
    //check('tituloSessao').notEmpty().withMessage('tituloSessao is required'), 
   // check('ordemSessao').notEmpty().withMessage('ordemSessao is required'), 
  ]; 

export const findAllSessaoValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
