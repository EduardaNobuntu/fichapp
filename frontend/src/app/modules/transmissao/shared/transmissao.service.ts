import { Injectable, Injector } from '@angular/core'; 
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Transmissao } from "app/modules/transmissao/shared/transmissao.model";
import { BaseResourceService } from 'app/shared/services/shared.service'; 
import { environment } from 'environments/environment'; 

@Injectable({
  providedIn: 'root'
})
export class TransmissaoService extends BaseResourceService<Transmissao> {

  protected http: HttpClient 

  constructor(protected override injector: Injector) { 
    var url = environment.backendUrl+"/api/transmissoes"; 

    super(url, injector, Transmissao.fromJson) 
  } 

  enviarEmailsContatos(transmissao: Transmissao, formularioID: string, contato: any[]): Observable<any> {
    const url = `${this.apiPath}/enviar-emails`;
    return this.http.post(url, { transmissao, formularioID, contato });
  }
}
