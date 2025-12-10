import { check, query } from 'express-validator'; 

export const createNewFormularioValidator = [ 
    check('nome').notEmpty().withMessage('nome is required'), 
    check('ativo').notEmpty().withMessage('ativo is required'), 
    check('descricao').notEmpty().withMessage('descricao is required'), 
    check('dataHoraInicio').notEmpty().withMessage('dataHoraInicio is required'), 
    check('numRespostaRelatorio').notEmpty().withMessage('numRespostaRelatorio is required'), 
    check('alternarEmSessoes').notEmpty().withMessage('alternarEmSessoes is required'), 
    //check('icone').notEmpty().withMessage('icone is required'), 
  ]; 

export const findAllFormularioValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
