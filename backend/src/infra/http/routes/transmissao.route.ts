import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { TransmissaoController } from '../controllers/transmissao.controller';
import { createNewTransmissaoValidator } from '../validators/transmissao.validator';

export default function defineRoute(app: Application) {
  const controller: TransmissaoController = new TransmissaoController();
  const router: Router = Router();
  // Create a new Transmissao 
  router.post('/', [checkUserAccess, ...createNewTransmissaoValidator, validateHeaders], controller.create);

  // Retrieve all transmissao 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll);
  // Retrieve cout transmissao
  router.get('/count', [checkUserAccess], controller.getCount);
  // Retrieve a single Transmissao with id 
  router.get('/:id', [checkUserAccess], controller.findById);
  // Update a Transmissao with id 
  router.put('/:id', [checkUserAccess], controller.update);
  // Delete a Transmissao with id 
  router.delete('/:id', [checkUserAccess], controller.delete);
  // Custom get Transmissao 
  router.post("/custom", [checkUserAccess], controller.customQuery);


  app.use('/api/transmissoes', router);
}; 
