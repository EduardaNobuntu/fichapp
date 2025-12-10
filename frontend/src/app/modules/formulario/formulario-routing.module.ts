import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FormularioFormComponent } from './formulario-form/formulario-form.component'; 
import { ListFormularioComponent } from './list-formulario/list-formulario.component'; 


const routes: Routes = [
  { path: '', component: ListFormularioComponent}, 
  { path: 'new', component: FormularioFormComponent}, 
  { path: ':id/edit', component: FormularioFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class FormularioRoutingModule { }
