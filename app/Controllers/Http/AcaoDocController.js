'use strict';

const Helpers = use('Helpers');
const Drive = use('Drive');
const { v4: newUuid } = require('uuid');
const Acao = use('App/Models/Acoes/Acao');
const AcaoDocs = use('App/Models/Acoes/AcaoDocs');


class AcaoDocController {

    /* Enviar um documento */
    async upload({ params, request, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(404).send({ response: "error", message: "Ação inválida!" });
            }

            const docProps = {
                types: ['pdf'],
                size: '10mb', // max size
                extnames: ['pdf']
            }

            // Aguardar um multipart form com o arquivo e o nome
            const docFile = request.file("doc_file", docProps); // nome + file
            const docName = request.input("doc_name"); // nome + value

            if (!docFile && !docName) {
                return response.status(400).send({ response: "error", message: "Arquivo inválido!" });
            }

            const uuid = newUuid();
            const docFileName = uuid + "." + docFile.extname;
            const docPath = `uploads/acoes/${acao.id}/docs/`;
            const fullDocPath = Helpers.tmpPath(docPath);

            try {
                // Salvar documento na pasta
                await docFile.move(fullDocPath, { name: docFileName, overwrite: true });

                if (!docFile.moved()) {
                    return response.status(500).send({ response: "error", message: "Erro ao salvar arquivo no servidor!" });
                }

                // Criar nome do documento no banco de dados
                const docData = {
                    id_acao: acao.id,
                    nm_doc: docName,
                    nm_doc_file: docFileName
                }
                await AcaoDocs.create(docData);

                return response.status(200).send({ response: "success", message: "Arquivo salvo com sucesso!", details: docData });
            }
            catch (error) {
                return response.status(500).send({ error: "Erro ao fazer o upload do arquivo" });
            }

        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar um documento */
    async show({ params, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(404).send({ response: "error", message: "Ação inválida!" });
            }

            // O arquivo existe?
            const docFileName = params.nm_doc_file;
            const docPath = `uploads/acoes/${params.id_acao}/docs/`;
            const fullDocPath = Helpers.tmpPath(docPath + docFileName);

            const fileExists = await Drive.exists(fullDocPath);

            if (!fileExists) {
                return response.status(404).send({ response: "error", message: "Arquivo não encontrado!" });
            }

            // Retorne o caminho do arquivo como resposta
            return response.download(fullDocPath);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = AcaoDocController;
