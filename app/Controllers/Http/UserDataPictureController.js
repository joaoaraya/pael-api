'use strict';

const { checkIsSameUser, checkIsUserPresidente, checkIsUserSecretarioVice } = require('../../Functions/RestricaoDeAcessos');
const Helpers = use('Helpers');
const Drive = use('Drive');
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const Sharp = require('sharp');

class UserDataPictureController {
    async upload({ auth, params, request, response }) {
        try {
            const tb_column = "id_cim"; // Qual coluna pesquisar
            const user = await User.query().where(tb_column, params.id_cim).first();
            const userData = await UserData.query().where(tb_column, params.id_cim).first();

            // O usuário existe?
            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }

            // Os dados do usuário existem?
            if (!userData) {
                return response.status(404).send({ response: "error", message: "Dados do usuário não encontrados!" });
            }

            // O usuário logado é o dono do perfil ou Presidente?
            const isUser = await checkIsSameUser(params.id_cim, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            if (!isUser && !isUserPresidente && !isUserSecretarioVice) {
                return response.status(403).send({ response: "error", message: "Permição negada!" });
            }


            const imageProps = {
                types: ['image'],
                size: '5mb', // max size
                extnames: ['png', 'gif', 'jpg', 'jpeg']
            }

            // Aguardar um multipart form com (nome + file)
            const imageFile = request.file("profile_picture", imageProps);

            if (!imageFile) {
                return response.status(400).send({ response: "error", message: "Arquivo de imagem inválido!" });
            }

            const imageName = `profile_picture_cim_${user.id_cim}.` + imageFile.extname;
            const imagePath = `uploads/userdata/user_cim_${user.id_cim}/profile_picture/`;
            const fullImagePath = Helpers.tmpPath(imagePath);

            try {
                // Salvar imagem na pasta
                await imageFile.move(fullImagePath, { name: imageName, overwrite: true });

                if (!imageFile.moved()) {
                    return response.status(500).send({ response: "error", message: "Erro ao salvar a imagem no servidor!" });
                }

                // Otimizar, redimensionar e cortar imagem
                const optimizeImage = async (size, prefixName) => {
                    await Sharp(fullImagePath + imageName)
                        .resize({
                            width: size,
                            height: size,
                            fit: Sharp.fit.cover
                        })
                        .toFile(fullImagePath + prefixName + '_' + imageName);
                }

                await Promise.all([
                    optimizeImage(64, 'small'),
                    optimizeImage(256, 'large')
                ]);

                // Atualizar nome da imagem no banco de dados
                await UserData.query().where(tb_column, params.id_cim).update({ nm_foto_file: imageName });

                // Apagar arquivo original (liberar espaço)
                await Drive.delete(fullImagePath + imageName);

                return response.status(200).send({ response: "success", message: "Foto atualizada!" });
            }
            catch (error) {
                return response.status(500).send({ error: "Erro ao fazer o upload da imagem" });
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    async show({ params, response }) {
        try {
            const defaultImagePath = 'public/images/defaultProfilePicture.png';

            const tb_column = "id_cim"; // Qual coluna pesquisar
            const userData = await UserData.query().where(tb_column, params.id_cim).first();

            if (!userData) {
                return response.download(defaultImagePath);
            }

            const imagePath = `uploads/userdata/user_cim_${params.id_cim}/profile_picture/`;
            const imageName = params.size + '_' + userData.nm_foto_file;
            const fullImagePath = Helpers.tmpPath(imagePath + imageName);

            // Verifique se o arquivo existe
            const fileExists = await Drive.exists(fullImagePath);

            if (!fileExists) {
                return response.download(defaultImagePath);
            }

            return response.download(fullImagePath);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

}

module.exports = UserDataPictureController;
