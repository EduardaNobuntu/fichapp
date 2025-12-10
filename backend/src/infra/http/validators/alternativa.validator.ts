import { check, query } from 'express-validator'; 

export const createNewAlternativaValidator = [ 
    check('codigoAlternativa').notEmpty().withMessage('codigoAlternativa is required'), 
    check('descricaoAlternativa').notEmpty().withMessage('descricaoAlternativa is required'), 
  ]; 

export const findAllAlternativaValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
