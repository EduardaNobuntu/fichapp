import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ContatoFormComponent } from './contato-form/contato-form.component'; 
import { ListContatoComponent } from './list-contato/list-contato.component'; 


const routes: Routes = [
  { path: '', component: ListContatoComponent}, 
  { path: 'new', component: ContatoFormComponent}, 
  { path: ':id/edit', component: ContatoFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class ContatoRoutingModule { }
