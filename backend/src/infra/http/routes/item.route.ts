import { Application, Router } from 'express';
import { checkUserAccess } from '../middlewares/checkUserAccess.middleware';
import validateHeaders from '../validators/index.validator';
import { ItemController } from '../controllers/item.controller';
import { createNewItemValidator } from '../validators/item.validator';

export default function defineRoute(app: Application){ 
  const controller : ItemController= new ItemController(); 
  const router: Router = Router(); 
    // Create a new Item 
  router.post('/', [checkUserAccess, ...createNewItemValidator, validateHeaders] , controller.create);

    // Retrieve all item 
  router.get('/', [checkUserAccess, validateHeaders], controller.findAll); 
    // Retrieve cout item
  router.get('/count', [checkUserAccess], controller.getCount); 
    // Retrieve a single Item with id 
  router.get('/:id', [checkUserAccess], controller.findById); 
    // Update a Item with id 
  router.put('/:id', [checkUserAccess], controller.update); 
    // Delete a Item with id 
  router.delete('/:id', [checkUserAccess], controller.delete); 
    // Custom get Item 
    router.post("/custom", [checkUserAccess], controller.customQuery);

    app.use('/api/itens', router); 
  }; 
