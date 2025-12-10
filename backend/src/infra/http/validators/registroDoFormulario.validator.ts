import { check, query } from 'express-validator'; 

export const createNewRegistroDoFormularioValidator = [ 
   // check('formulario').notEmpty().withMessage('formulario is required'), 
   // check('usuario').notEmpty().withMessage('usuario is required'), 
   // check('detalhesDoRegistro').notEmpty().withMessage('detalhesDoRegistro is required'), 
   // check('dataDeRegistro').notEmpty().withMessage('dataDeRegistro is required'), 
   // check('registroByLink').notEmpty().withMessage('registroByLink is required'), 
   // check('wasEdited').notEmpty().withMessage('wasEdited is required'), 
   // check('editedBy').notEmpty().withMessage('editedBy is required'), 
   // check('editedAt').notEmpty().withMessage('editedAt is required'), 
  ]; 

export const findAllRegistroDoFormularioValidator = [ 
  query('page').notEmpty().isNumeric().withMessage('Only digits allowed in title page'), 
  query('limit').optional().isNumeric().withMessage('Only digits allowed in title limit') 
  ]; 
