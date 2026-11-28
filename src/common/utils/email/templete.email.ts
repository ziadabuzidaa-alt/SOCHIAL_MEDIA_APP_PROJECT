import {
  facebookLink,
  instegramLink,
  twitterLink,
} from "../../../config/config";

export const emailTemplate = ({
  code,
  title,
}: {
  code: number;
  title: string;
}): string => {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style type="text/css">
    body { background-color: #88BDBF; margin: 0px; }
  </style>
</head>
<body style="margin:0px;background-color:#88BDBF;">
  <table border="0" width="50%" style="margin:auto;padding:30px;background-color:#F3F3F3;border:1px solid #630E2B;">
    <tr>
      <td>
        <table border="0" width="100%">
          <tr>
            <td>
              <h1>
                <img width="100" src="https://res.cloudinary.com/ddajommsw/image/upload/v1670702280/Group_35052_icaysu.png" alt="logo" />
              </h1>
            </td>
           
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td>
        <table border="0" cellpadding="0" cellspacing="0" style="text-align:center;width:100%;background-color:#fff;">
          <tr>
            <td style="background-color:#630E2B;height:100px;font-size:50px;color:#fff;">
              <img width="50" height="50" src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703716/Screenshot_1100_yne3vo.png" alt="icon" />
            </td>
          </tr>
          <tr>
            <td>
              <h1 style="padding-top:25px;color:#630E2B;">${title}</h1>
            </td>
          </tr>
          <tr>
            <td>
              <p style="padding:0px 100px;">
                Use this code to verify your account. It expires in 2 minutes.
              </p>
            </td>
          </tr>
          <tr>
            <td>
              <p style="display:inline-block;margin:10px 0px 30px 0px;border-radius:4px;padding:10px 20px;border:0;color:#fff;background-color:#630E2B;font-size:24px;letter-spacing:4px;">
                ${code}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td>
        <table border="0" width="100%" style="border-radius:5px;text-align:center;">
          <tr>
            <td>
              <h3 style="margin-top:10px;color:#000;">Stay in touch</h3>
            </td>
          </tr>
          <tr>
            <td>
              <div style="margin-top:20px;">
                <a href="${facebookLink}" style="text-decoration:none;">
                  <span style="padding:10px 9px;color:#fff;border-radius:50%;">
                    <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group35062_erj5dx.png" width="50" height="50" alt="facebook" />
                  </span>
                </a>

                <a href="${instegramLink}" style="text-decoration:none;">
                  <span style="padding:10px 9px;color:#fff;border-radius:50%;">
                    <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group35063_zottpo.png" width="50" height="50" alt="instagram" />
                  </span>
                </a>

                <a href="${twitterLink}" style="text-decoration:none;">
                  <span style="padding:10px 9px;color:#fff;border-radius:50%;">
                    <img src="https://res.cloudinary.com/ddajommsw/image/upload/v1670703402/Group_35064_i8qtfd.png" width="50" height="50" alt="twitter" />
                  </span>
                </a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};
