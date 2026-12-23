import { Router } from "express";
import { profile, rotateToken, updateuser,logout, twoStepVerification, confirmTwoStepVerification } from "./user.service.js";
import { successResponse } from "../../common/utils/success.response.js";
import { authentication, authorization } from "../../middleware/authentication.middleware.js";
import { TokenType } from "../../common/enum/security.enum.js";
import { Role } from "../../common/enum/role.js";
import { fileValidation, localFileUpload } from "../../common/utils/index.js";
import { uploadMiddleware } from "../../middleware/multer.middleware.js";
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from "../authentication/authentication.validation.js"
import { StorageApproachEnum } from "../../common/enum/multer.enum.js";
import { updateMessagingSettings } from "./user.validation.js";

const router=Router()

router.get("/messaging-settings", authentication(), async (req, res) => {
    return successResponse({ res, data: req.user.messagingSettings ?? {} });
});

router.patch("/messaging-settings", authentication(), validation(updateMessagingSettings), async (req, res) => {
    const entries = Object.entries(req.validate.body);
    req.user.messagingSettings = { ...(req.user.messagingSettings?.toObject?.() ?? req.user.messagingSettings ?? {}), ...Object.fromEntries(entries) };
    await req.user.save();
    return successResponse({ res, data: req.user.messagingSettings });
});

router.patch("/profile-image",authentication(),
uploadMiddleware({
    multermiddleware:localFileUpload({maxFileSize:2,storageApproach:StorageApproachEnum.DISK}).single("attach"),
    customPath:"user_mazen",
    validation:fileValidation.image


}),
async(req , res ,next)=>{
    req.user.image=req.file.FinalPath 
    await req.user.save()
    return successResponse({res,data:{user:req.user}})
})




router.get("/",authentication(),async(req , res , next)=>{    //get profile
    const data=await profile(req.user)
    return successResponse({res,data})
})

router.patch("/",authentication(),authorization(Role.ADMIN),async(req , res ,next)=>{
    const data=await updateuser(req.user._id,req.body)
    return successResponse({res,data})
})

router.post("/rotate-token",authentication(TokenType.REFRESH),async(req , res ,next)=>{
    const data=await rotateToken(req.payload,req.user,`${req.protocol}://${req.host}`)
    return successResponse({res,data})
})

router.post("/logout",authentication(),async(req , res ,next)=>{
    const data=await logout(req.payload,req.user,req.body)
    return successResponse({res,data})
})

router.post("/2-step-verification",authentication(),async(req , res, next)=>{
    const data=await twoStepVerification({userId:req.user._id})
    return successResponse({res,data})
})

router.post("/2-step-verification/confirm",authentication(),validation(validators.confirmTwoStepVerification),
  async (req, res, next) => {

    const data = await confirmTwoStepVerification({
      userId: req.user._id,
      otp: req.body.otp
    });

    return successResponse({ res, data });
  }
);






export default router