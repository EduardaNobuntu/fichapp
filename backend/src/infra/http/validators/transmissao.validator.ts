import { check, query } from 'express-validator'; 

export const createNewTransmissaoValidator = [ 
    //check('nome').notEmpty().withMessage('nome is required'), 
    //check('assunto').notEmpty().withMessage('assunto is required'), 
    //check('mensagem').notEmpty().withMessage('mensagem is required'), 
    //check('emailRemetente').notEmpty().withMessage('emailRemetente is required'), 
    //check('emailSenha').notEmpty().withMessage('emailSenha is required'), 
    //check('contato').notEmpty().withMessage('contato is required'), 
    //check('formulario').notEmpty().withMessage('formulario is required'), 
  ]; 

export const findAllTransmissaoValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
