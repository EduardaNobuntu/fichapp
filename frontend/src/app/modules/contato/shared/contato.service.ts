import { Injectable, Injector } from '@angular/core'; 
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Contato } from "app/modules/contato/shared/contato.model";
import { BaseResourceService } from 'app/shared/services/shared.service'; 
import { environment } from 'environments/environment'; 

@Injectable({
  providedIn: 'root'
})
export class ContatoService extends BaseResourceService<Contato> {

  protected http: HttpClient 

  constructor(protected override injector: Injector) { 
    var url = environment.backendUrl+"/api/contatos"; 

    super(url, injector, Contato.fromJson) 
  } 

    enviarEmailsContatos(formularioID: string, contato: any[]): Observable<any> {
      const url = `${this.apiPath}/enviar-emails`;
      console.log('Enviando para URL:', url);
      return this.http.post(url, { formularioID, contato });
    }
}
