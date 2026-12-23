
import multer from "multer";
import { badRequestException } from "../common/exceptions/index.js";
import { processFileMulterUpload } from "../common/utils/index.js";

export const uploadMiddleware = ({
    isrequired = true,
    multermiddleware,
    customPath = "general",
    validation = []
}) => {

    return (req, res, next) => {

        multermiddleware(req, res, async (error) => {

            if (error) {

                if (
                    error instanceof multer.MulterError &&
                    error.code === "LIMIT_FILE_SIZE"
                ) {
                    next(badRequestException("file size exceeded"));
                    return;
                }

                next(badRequestException(error.message));
                return;
            }

            try {

                const existsFiles =
                    Boolean(req.file) ||
                    (Array.isArray(req.files) && req.files.length > 0) ||
                    (
                        req.files &&
                        typeof req.files === "object" &&
                        Object.keys(req.files).length > 0
                    );

                if (isrequired && !existsFiles) {
                    next(badRequestException("file is required"));
                    return;
                }

                await processFileMulterUpload({
                    req,
                    customPath,
                    validation
                });

                next();

            } catch (error) {
                next(error);
            }
        });
    };
};
