import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ItemFormComponent } from './item-form/item-form.component'; 
import { ListItemComponent } from './list-item/list-item.component'; 


const routes: Routes = [
  { path: '', component: ListItemComponent}, 
  { path: 'new', component: ItemFormComponent}, 
  { path: ':id/edit', component: ItemFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class ItemRoutingModule { }
