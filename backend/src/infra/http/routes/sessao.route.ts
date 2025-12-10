import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { SessaoController } from '../controllers/sessao.controller';
import { createNewSessaoValidator } from '../validators/sessao.validator';

export default function defineRoute(app: Application){ 
  const controller : SessaoController= new SessaoController(); 
  const router: Router = Router(); 
    // Create a new Sessao 
  router.post('/', [checkUserAccess, ...createNewSessaoValidator, validateHeaders] , controller.create);

    // Retrieve all sessao 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll); 
    // Retrieve cout sessao
  router.get('/count', [checkUserAccess], controller.getCount); 
    // Retrieve a single Sessao with id 
  router.get('/:id', [checkUserAccess], controller.findById); 
    // Update a Sessao with id 
  router.put('/:id', [checkUserAccess], controller.update); 
    // Delete a Sessao with id 
  router.delete('/:id', [checkUserAccess], controller.delete); 
    // Custom get Sessao 
    router.post("/custom", [checkUserAccess], controller.customQuery);

    app.use('/api/sessoes', router); 
  }; 
