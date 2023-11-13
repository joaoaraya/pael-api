'use strict';

const Route = use('Route');

/* Testes */
//Route.post("register", "AuthController.register"); // Cadastrar user
//Route.post("registerMulti", "AuthController.multiRegister"); // Cadastrar muitos users

Route.post("login", "AuthController.login");
Route.get("userdata/picture/:id_cim/:size", "profilePictureController.show"); // Mostrar foto de perfil

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {

    //Route.get("alluserdata", "userDataController.index"); // Mostrar todos dados
    //Route.post("userdata", "userDataController.store"); // Criar dados

    Route.get("userdata/:id_cim", "userDataController.show"); // Ver dados específicos
    Route.put("userdata/:id_cim", "userDataController.update"); // Atualizar dados específicos
    Route.put("userdata/picture/:id_cim", "profilePictureController.upload"); // Atualizar foto de perfil

}).middleware(['auth']);