import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { IContato, Contato } from "../entities/contato.model"; 
import { EmailService } from "../services/email.service";
import FormularioRepository from "./formulario.repository";

export default class ContatoRepository extends BaseRepository<IContato, Contato> { 
  private emailService: EmailService;
  private formularioRepository: FormularioRepository;

  constructor(tenantConnection: TenantConnection) { 
    const _adapter: IDatabaseAdapter<IContato, Contato> =
      createDbAdapter<IContato, Contato>(
        tenantConnection.models!.get("Contato"),
        tenantConnection.databaseType,
        tenantConnection.connection,
        Contato.fromJson
      );

    super(_adapter, tenantConnection); 
    this.formularioRepository = new FormularioRepository(tenantConnection); // ✅ para buscar o formulário

    this.emailService = new EmailService(); // ✅ cria instância para uso
  } 
    
  async enviarEmails(formularioID: string, contato: IContato): Promise<void> {
    console.log(`[ContatoRepository.enviarEmails] Enviando e-mail para formulário ID: ${formularioID} e contato:`, contato);

    if (!contato.email) {
      console.warn(`Contato ${contato.nome} não possui e-mail, ignorando envio.`);
      return;
    }

    try {
      const formulario = await this.formularioRepository.findById(Number(formularioID));

      if (!formulario) {
        console.error(`❌ Formulário com ID ${formularioID} não encontrado.`);
        return;
      }

      // Conteúdo vindo do editor
      let mensagemBruta = formulario.corpoDoEmail ||
        `Olá {{nome}}, você recebeu uma mensagem referente ao formulário {{formularioID}}.`;


      // 🔥 Aqui substitui TODAS as variáveis automaticamente
      const mensagemProcessada = this.processarTemplate(mensagemBruta, {
        contato,
        formulario,
        formularioID
      });

      const corpoEmail = `
        <div style="font-family: Arial, sans-serif; color: #333; font-size: 14px;">
          <div>${mensagemProcessada}</div>
          <p style="margin-top: 20px;">
            Atenciosamente,<br />
            <strong>Equipe</strong>
          </p>
        </div>
      `;

      const subject = this.processarTemplate(formulario.assuntoEmail || "", {
        contato,
        formulario,
        formularioID
      });


      console.log(`Enviando e-mail para ${contato.email} com assunto: ${subject}`);

      await this.emailService.sendEmailWithDefaultEmail({
        to: contato.email,
        subject,
        html: corpoEmail
      });

      console.log(`✅ E-mail enviado para ${contato.email}`);
    } catch (error) {
      console.error(`❌ Erro ao enviar e-mail para ${contato.email}:`, error);
    }
  }


  private processarTemplate(template: string, dados: any): string {
    return template.replace(/{{\s*([\w\.]+)\s*}}/g, (match, path) => {
      const value = this.getValueByPath(dados, path);
      return value !== undefined ? value : match;
    });
  }

  private getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, key) => {
      return acc && acc[key] !== undefined ? acc[key] : undefined;
    }, obj);
  }

}