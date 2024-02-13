'use strict';

const { checkIsSameUser, checkIsUserPresidente } = require('../../Functions/RestricaoDeAcessos');
const Helpers = use('Helpers');
const Drive = use('Drive');
const { v4: newUuid } = require('uuid');
const PublicDoc = use('App/Models/PublicDoc');


class PublicDocController {

    /* Enviar um documento */
    async upload({ auth, request, response }) {
        try {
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
            const docPath = `uploads/public/docs/`;
            const fullDocPath = Helpers.tmpPath(docPath);

            try {
                // Salvar documento na pasta
                await docFile.move(fullDocPath, { name: docFileName, overwrite: true });

                if (!docFile.moved()) {
                    return response.status(500).send({ response: "error", message: "Erro ao salvar arquivo no servidor!" });
                }

                // Criar nome do documento no banco de dados
                const docData = {
                    nm_doc: docName,
                    nm_doc_file: docFileName,
                    id_cim_autor: auth.user.id_cim
                }
                await PublicDoc.create(docData);

                return response.status(200).send({ response: "success", message: "Documento publicado!", details: docData });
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
            // O arquivo existe?
            const docFileName = params.nm_doc_file;
            const docPath = `uploads/public/docs/`;
            const fullDocPath = Helpers.tmpPath(docPath + docFileName);

            const fileExists = await Drive.exists(fullDocPath);

            if (!fileExists) {
                return response.status(404).send({ response: "error", message: "Documento não encontrado!" });
            }

            // Retorne o caminho do arquivo como resposta
            return response.download(fullDocPath);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar lista de todos documentos */
    async index({ response }) {
        try {
            const publicDoc = await PublicDoc.query().orderBy('nm_doc', 'asc').fetch();

            if (!publicDoc) {
                return response.status(404).send({ response: "warning", message: "Nenhum documento público criado!" });
            }

            let publicDocs = publicDoc.rows.map(doc => ({
                id: doc.id,
                nome: doc.nm_doc,
                nomeArquivo: doc.nm_doc_file,
                cimAutor: doc.id_cim_autor
            }));

            return publicDocs;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Atualizar nome do documento */
    async update({ auth, params, request, response }) {
        try {
            // O documento existe?
            const publicDoc = await PublicDoc.query().where("nm_doc_file", params.nm_doc_file).first();

            if (!publicDoc) {
                return response.status(404).send({ response: "error", message: "Documento não encontrado!" });
            }

            // O usuário logado é Autor do documento ou Presidente?
            const isUser = await checkIsSameUser(publicDoc.id_cim_autor, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUser && !isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Permição negada!" });
            }


            const data = request.only(["nm_doc"]);

            if (!data.nm_doc) {
                return response.status(204).send({ response: "error", message: "Nenhum dado informado!" });
            }

            // Renomear documento
            if (data.nm_doc !== undefined) {

                const setNomeDoc = await PublicDoc.query()
                    .where("nm_doc_file", params.nm_doc_file)
                    .update({ nm_doc: data.nm_doc });

                if (!setNomeDoc) {
                    return response.status(422).send({ response: "error", message: "Não foi possível renomear o documento!" });
                }
            }

            return response.status(200).send({ response: "success", message: "Documento atualizado!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Remover um documento */
    async destroy({ params, response }) {
        try {
            // O documento existe?
            const publicDoc = await PublicDoc.query().where("nm_doc_file", params.nm_doc_file).first();

            if (!publicDoc) {
                return response.status(404).send({ response: "error", message: "Documento não encontrado!" });
            }

            // Apagar arquivo
            const docPath = Helpers.tmpPath(`uploads/public/docs/${publicDoc.nm_doc_file}`);
            const fileExists = await Drive.exists(docPath);

            if (fileExists) {
                await Drive.delete(docPath);
            }

            // Apagar dados do arquivo
            await publicDoc.delete();

            return response.status(200).send({ response: "success", message: "Documento removido!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = PublicDocController;
