import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TransmissaoFormComponent } from './transmissao-form/transmissao-form.component'; 
import { ListTransmissaoComponent } from './list-transmissao/list-transmissao.component'; 


const routes: Routes = [
  { path: '', component: ListTransmissaoComponent}, 
  { path: 'new', component: TransmissaoFormComponent}, 
  { path: ':id/edit', component: TransmissaoFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class TransmissaoRoutingModule { }
