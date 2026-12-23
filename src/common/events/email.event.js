import { EventEmitter } from "node:events"
import { sendemail } from "../utils/email/send.email.js"
import { confirmEmailTemplate } from "../utils/email/templates/confirmemail.template.js";
export const emailEvent=new EventEmitter()

emailEvent.on("sendEmail",async({
      recipent,
      subject,
      data
})=>{
   try{
    await sendemail({
      ...recipent,
      subject,
      html:  confirmEmailTemplate({subject,data})
    });

   }catch(error){
    console.log(error)
    console.log("fail to send email")

   }
})