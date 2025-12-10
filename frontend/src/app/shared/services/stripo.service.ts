import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StripoService {

    url = environment.backendUrl + '/stripo';
  

  constructor(private http: HttpClient) {}

  /** Aguarda o script do Stripo estar carregado no window */
  private waitForStripo(): Promise<void> {
    return new Promise(resolve => {
      const check = () => {
        if ((window as any).Stripo) {
          resolve();
        } else {
          setTimeout(check, 50);
        }
      };
      check();
    });
  }

  /** Carrega token do backend */
  private obterToken(): Promise<string> {
    return this.http.get(this.url + '/stripo-session', { responseType: 'text' }).toPromise();
  }

  /** Inicializa Stripo */
  async init(config: { pluginId: string, locale?: string }) {
    await this.waitForStripo();
    const token = await this.obterToken();

    (window as any).Stripo.init({
      apiRequestData: {
        token,
        pluginId: config.pluginId
      },
      settings: {
        locale: config.locale || 'en'
      }
    });
  }
}
