import { check, query } from 'express-validator'; 

export const createNewItemValidator = [ 
   // check('codigo').notEmpty().withMessage('codigo is required'), 
   // check('descricao').notEmpty().withMessage('descricao is required'), 
    //check('tipoPergunta').notEmpty().withMessage('tipoPergunta is required'), 
   // check('obrigatoria').notEmpty().withMessage('obrigatoria is required'), 
   // check('outro').notEmpty().withMessage('outro is required'), 
  //  check('sessao').notEmpty().withMessage('sessao is required'), 
  ]; 

export const findAllItemValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
