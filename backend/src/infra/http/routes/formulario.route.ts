import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { FormularioController } from '../controllers/formulario.controller';
import { createNewFormularioValidator } from '../validators/formulario.validator';

export default function defineRoute(app: Application) {
  const controller: FormularioController = new FormularioController();
  const router: Router = Router();
  // Create a new Formulario 
  router.post('/', [checkUserAccess, ...createNewFormularioValidator, validateHeaders], controller.create);

  // Retrieve all formulario 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll);
  // Retrieve cout formulario
  router.get('/count', [checkUserAccess], controller.getCount);
  // Retrieve a single Formulario with id 
  router.get('/:id', [checkUserAccess], controller.findById);
  // Update a Formulario with id 
  router.put('/:id', [checkUserAccess], controller.update);
  // Delete a Formulario with id 
  router.delete('/:id', [checkUserAccess], controller.delete);
  // Custom get Formulario 
  router.post("/custom", [checkUserAccess], controller.customQuery);


  router.get('/export/:id', [checkUserAccess], controller.exportToJson);
  router.post('/saveJson', [checkUserAccess], controller.saveJson);
  router.get('/item/:id/:descricao', [checkUserAccess], controller.getItemDoFormulario);
  router.post('/session-titles', [checkUserAccess], controller.saveSessionTitles);
  

  app.use('/api/formularios', router);
}; 
