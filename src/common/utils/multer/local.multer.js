
import multer from "multer";
import { randomUUID } from "crypto";
import {
    mkdir,
    unlink,
    writeFile,
    rename,
    copyFile
} from "fs/promises";
import { tmpdir } from "os";
import { basename, extname, resolve } from "path";
import {
    fileTypeFromBuffer,
    fileTypeFromFile
} from "file-type";
import { badRequestException } from "../../exceptions/index.js";
import { StorageApproachEnum } from "../../enum/multer.enum.js";

export const fileValidation = {
    image: ["image/jpeg", "image/png", "image/gif"],
    files: ["application/json", "application/pdf"]
};

export const localFileUpload = ({
    maxFileSize = 5,
    storageApproach = StorageApproachEnum.MEMORY
} = {}) => {

    const storage =
        storageApproach === StorageApproachEnum.MEMORY
            ? multer.memoryStorage()
            : multer.diskStorage({
                destination(req, file, callback) {
                    callback(null, tmpdir());
                },
                filename(req, file, callback) {
                    callback(
                        null,
                        `${randomUUID()}${extname(file.originalname)}`
                    );
                }
            });

    return multer({
        storage,
        limits: {
            fileSize: maxFileSize * 1024 * 1024
        }
    });
};

export const processFile = async ({
    customPath,
    file,
    validation = []
}) => {

    const result = file.path
        ? await fileTypeFromFile(file.path)
        : await fileTypeFromBuffer(file.buffer);

    if (!result || !validation.includes(result.mime)) {
        throw badRequestException("invalid file format type");
    }

    return result;
};

export const processFiles = async ({
    customPath,
    files = [],
    validation = []
}) => {

    const validatedFiles = [];

    for (const file of files) {

        const result = await processFile({
            customPath,
            file,
            validation
        });

        validatedFiles.push({
            file,
            result
        });
    }

    return validatedFiles;
};

export const saveFile = async ({
    customPath = "general",
    file,
    result
}) => {

    const directory = resolve(`./assets/${customPath}`);

    await mkdir(directory, { recursive: true });

    const finalPath = `./assets/${customPath}/${randomUUID()}.${result.ext}`;
    const absoluteFinalPath = resolve(finalPath);

    try {

        if (file.path) {

            try {
                await rename(file.path, absoluteFinalPath);
            } catch (error) {

                if (error.code === "EXDEV") {
                    await copyFile(file.path, absoluteFinalPath);
                    await unlink(file.path);
                } else {
                    throw error;
                }
            }

            file.path = absoluteFinalPath;
            file.destination = directory;
            file.filename = basename(absoluteFinalPath);

        } else {

            await writeFile(absoluteFinalPath, file.buffer);
        }

        file.FinalPath = finalPath;

        return file;

    } catch (error) {

        await unlink(absoluteFinalPath).catch(() => undefined);

        throw error;
    }
};

export const saveFiles = async ({
    customPath,
    files = []
}) => {

    const savedFiles = [];

    try {

        for (const item of files) {

            const savedFile = await saveFile({
                customPath,
                file: item.file,
                result: item.result
            });

            savedFiles.push(savedFile);
        }

        return savedFiles;

    } catch (error) {

        for (const file of savedFiles) {
            await unlink(resolve(file.FinalPath)).catch(() => undefined);
        }

        throw error;
    }
};

export const processFileds = async ({
    customPath,
    fields = {},
    validation = []
}) => {

    const uploadedFiles = [];

    for (const field of Object.keys(fields)) {

        const filesuploaded = await processFiles({
            customPath,
            files: fields[field],
            validation
        });

        uploadedFiles.push({
            field,
            filesuploaded
        });
    }

    return uploadedFiles;
};

export const processFileMulterUpload = async ({
    req,
    customPath = "general",
    validation = []
}) => {

    let validatedFiles = [];
    let filesToSave = [];

    const uploadedFiles = req.file
        ? [req.file]
        : Array.isArray(req.files)
            ? req.files
            : req.files && typeof req.files === "object"
                ? Object.values(req.files).flat()
                : [];

    try {

        if (req.file) {

            const result = await processFile({
                customPath,
                file: req.file,
                validation
            });

            validatedFiles.push({
                file: req.file,
                result
            });

        } else if (Array.isArray(req.files)) {

            validatedFiles = await processFiles({
                customPath,
                files: req.files,
                validation
            });

        } else if (
            req.files &&
            typeof req.files === "object"
        ) {

            validatedFiles = await processFileds({
                customPath,
                fields: req.files,
                validation
            });
        }

        if (req.file || Array.isArray(req.files)) {

            filesToSave = validatedFiles;

        } else {

            for (const field of validatedFiles) {
                filesToSave.push(...field.filesuploaded);
            }
        }

        const savedFiles = await saveFiles({
            customPath,
            files: filesToSave
        });

        req.savedFiles = savedFiles;

        return savedFiles;

    } catch (error) {

        for (const file of uploadedFiles) {
            if (file.path) {
                await unlink(file.path).catch(() => undefined);
            }
        }

        throw error;
    }
};
