import { Application, Router } from 'express';
import axios from 'axios';

export default function defineRoute(app: Application) {
    {
        const router = Router();
        router.get('/stripo-session', async (req, res) => {
            try {
                const response = await axios.post(
                    "https://plugins.stripo.email/api/v1/auth",
                    {
                        pluginId: process.env.STRIPO_CLIENT_ID,
                        secretKey: process.env.STRIPO_SECRET_KEY
                    }
                );
                console.log("Token Stripo gerado com sucesso.");
                return res.send(response.data.token);
            } catch (err) {
                console.error(err);
                return res.status(500).send("Erro ao gerar token da Stripo");
            }
        });

        app.use('/api/stripo', router);

    }
}