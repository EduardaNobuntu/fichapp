import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { RegistroDoFormularioController } from '../controllers/registroDoFormulario.controller';
import { createNewRegistroDoFormularioValidator } from '../validators/registroDoFormulario.validator';

export default function defineRoute(app: Application){ 
  const controller : RegistroDoFormularioController= new RegistroDoFormularioController(); 
  const router: Router = Router(); 
    // Create a new RegistroDoFormulario 
  router.post('/', [checkUserAccess, ...createNewRegistroDoFormularioValidator, validateHeaders] , controller.create);

    // Retrieve all registrosDoFormulario 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll); 
    // Retrieve cout registrosDoFormulario
  router.get('/count', [checkUserAccess], controller.getCount); 
    // Retrieve a single RegistroDoFormulario with id 
  router.get('/:id', [checkUserAccess], controller.findById); 
    // Update a RegistroDoFormulario with id 
  router.put('/:id', [checkUserAccess], controller.update); 
    // Delete a RegistroDoFormulario with id 
  router.delete('/:id', [checkUserAccess], controller.delete); 
    // Custom get RegistroDoFormulario 
    router.post("/custom", [checkUserAccess], controller.customQuery);

    router.post("/usuario/:usuarioID", [checkUserAccess], controller.findByUsuario);
    router.post("/usuarioitem/:usuarioID/:itemFormularioID", [checkUserAccess], controller.findByUsuarioAndItemFormulario);

    app.use('/api/registrosDoFormulario', router); 
  }; 
