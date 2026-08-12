exports.handler = async (event) => {

  const headers = {
    "Content-Type": "application/json"
  };


  // Autoriser uniquement POST
  if (event.httpMethod !== "POST") {

    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        success: false,
        error: "Méthode non autorisée"
      })
    };

  }


  try {

    const body =
      JSON.parse(event.body || "{}");


    const {
      nom,
      telephone,
      offre,
      prix,
      paiement,
      message
    } = body;


    // Vérification des données
    if (
      !nom ||
      !telephone ||
      !offre ||
      !prix
    ) {

      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Veuillez remplir tous les champs obligatoires."
        })
      };

    }


    // Vérification des variables PayDunya
    const masterKey =
      process.env.PAYDUNYA_MASTER_KEY;

    const privateKey =
      process.env.PAYDUNYA_PRIVATE_KEY;

    const publicKey =
      process.env.PAYDUNYA_PUBLIC_KEY;


    if (
      !masterKey ||
      !privateKey ||
      !publicKey
    ) {

      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error:
            "Les clés PayDunya ne sont pas configurées dans Netlify."
        })
      };

    }


    /*
      Création de la facture PayDunya
    */

    const data = {

      invoice: {

        total_amount: Number(prix),

        description:
          `${offre} - Client : ${nom}`

      },

      store: {

        name: "IPCI SERVICE",

        tagline:
          "Abonnements IPTV et Box TV",

        postal_address:
          "Yamoussoukro, Côte d'Ivoire",

        phone:
          telephone

      },

      actions: {

        callback_url:
          "https://TON-SITE.netlify.app/.netlify/functions/callback",

        return_url:
          "https://TON-SITE.netlify.app/success.html",

        cancel_url:
          "https://TON-SITE.netlify.app/cancel.html"

      }

    };


    const response = await fetch(
      "https://app.paydunya.com/api/v1/checkout-invoice/create",
      {

        method: "POST",

        headers: {

          "Content-Type":
            "application/json",

          "PAYDUNYA-MASTER-KEY":
            masterKey,

          "PAYDUNYA-PRIVATE-KEY":
            privateKey,

          "PAYDUNYA-TOKEN":
            publicKey

        },

        body:
          JSON.stringify(data)

      }
    );


    const resultat =
      await response.json();


    if (!response.ok) {

      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          success: false,
          error:
            resultat.description ||
            resultat.message ||
            "PayDunya a refusé la demande."
        })
      };

    }


    /*
      PayDunya renvoie normalement
      un token et une URL de paiement.
    */

    const url =
      resultat.response_text ||
      resultat.url;


    if (!url) {

      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error:
            "PayDunya n'a pas renvoyé de lien de paiement."
        })
      };

    }


    return {

      statusCode: 200,

      headers,

      body: JSON.stringify({

        success: true,

        url: url

      })

    };


  } catch (error) {

    console.error(error);


    return {

      statusCode: 500,

      headers,

      body: JSON.stringify({

        success: false,

        error:
          error.message ||
          "Erreur interne du serveur."

      })

    };

  }

};
