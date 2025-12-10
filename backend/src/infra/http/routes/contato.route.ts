import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { ContatoController } from '../controllers/contato.controller';
import { createNewContatoValidator } from '../validators/contato.validator';

export default function defineRoute(app: Application) {
  const controller: ContatoController = new ContatoController();
  const router: Router = Router();
  // Create a new Contato 
  router.post('/', [checkUserAccess, ...createNewContatoValidator, validateHeaders], controller.create);

  // Retrieve all contato 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll);
  // Retrieve cout contato
  router.get('/count', [checkUserAccess], controller.getCount);
  // Retrieve a single Contato with id 
  router.get('/:id', [checkUserAccess], controller.findById);
  // Update a Contato with id 
  router.put('/:id', [checkUserAccess], controller.update);
  // Delete a Contato with id 
  router.delete('/:id', [checkUserAccess], controller.delete);
  // Custom get Contato 
  router.post("/custom", [checkUserAccess], controller.customQuery);
  // Enviar emails para contatos
  router.post('/enviar-emails', [checkUserAccess], controller.enviarEmailsContatos);

  app.use('/api/contatos', router);
}; 
