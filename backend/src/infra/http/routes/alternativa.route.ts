import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { AlternativaController } from '../controllers/alternativa.controller';
import { createNewAlternativaValidator } from '../validators/alternativa.validator';

export default function defineRoute(app: Application){ 
  const controller : AlternativaController= new AlternativaController(); 
  const router: Router = Router(); 
    // Create a new Alternativa 
  router.post('/', [checkUserAccess, ...createNewAlternativaValidator, validateHeaders] , controller.create);

    // Retrieve all alternativa 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll); 
    // Retrieve cout alternativa
  router.get('/count', [checkUserAccess], controller.getCount); 
    // Retrieve a single Alternativa with id 
  router.get('/:id', [checkUserAccess], controller.findById); 
    // Update a Alternativa with id 
  router.put('/:id', [checkUserAccess], controller.update); 
    // Delete a Alternativa with id 
  router.delete('/:id', [checkUserAccess], controller.delete); 
    // Custom get Alternativa 
    router.post("/custom", [checkUserAccess], controller.customQuery);

    app.use('/api/alternativas', router); 
  }; 
