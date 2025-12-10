import { check, query } from 'express-validator'; 

export const createNewContatoValidator = [ 
    check('nome').notEmpty().withMessage('nome is required'), 
    check('email').notEmpty().withMessage('email is required'), 
    check('telefone').notEmpty().withMessage('telefone is required'), 
  ]; 

export const findAllContatoValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
