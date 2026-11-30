
const { userSchema } = require("../validation/userSchema");
const { taskSchema, patchTaskSchema } = require("../validation/taskSchema");

//userSchema
describe("user object validation tests", () => {
    it("1. doesn't permit a trivial password", () => {
        const { error } = userSchema.validate(
            { name: "Bob", email: "bob@sample.com", password: "password" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key == "password"),
        ).toBeDefined();
    });

    it("2. requires an email", () => {
        const { error } = userSchema.validate(
            { name: "Bob", password: "Pa$$word20" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "email"),
        ).toBeDefined();
    });

    it("3. doesn't accept an invalid email", () => {
        const { error } = userSchema.validate(
            { name: "Bob", email: "bob@sample" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "email"),
        ).toBeDefined();
    });

    it("4. requires a password", () => {
        const { error } = userSchema.validate(
            { name: "Bob", email: "bob@sample.com" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "password"),
        ).toBeDefined();
    });

    it("5. requires name", () => {
        const { error } = userSchema.validate(
            { email: "bob@sample.com", password: "Pa$$word20" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "name"),
        ).toBeDefined();
    });

    it("6. name must be valid (3 to 30 characters)", () => {
        const { error } = userSchema.validate(
            { name: "Jo", email: "bob@sample.com", password: "Pa$$word20" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "name"),
        ).toBeDefined();
    });

    /*
    it("extra. rejects a name longer than 30 characters", () => {
        const { error } = userSchema.validate(
            {
                name: "Joan Evan Hubbert Second III Britanny Forever",
                email: "bob@sample.com",
                password: "Pa$$word20",
            },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "name"),
        ).toBeDefined();
    });
    */

    it("7. valid user object returns no error", () => {
        const { error } = userSchema.validate(
            { name: "Jolanda Evan Hubbert", email: "bob@sample.com", password: "Pa$$word20" },
            { abortEarly: false },
        );

        expect(error).toBeFalsy();
    });
});

//taskSchema
describe("task object validation tests", () => {
    it("8. requires a title", () => {
        const { error } = taskSchema.validate(
            { isCompleted: "false" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key == "title"),
        ).toBeDefined();
    });

    it("9. isCompleted must be valid", () => {
        const { error } = taskSchema.validate(
            { title: "First task", isCompleted: "yes" },
            { abortEarly: false },
        );

        expect(
            error.details.find((detail) => detail.context.key === "isCompleted"),
        ).toBeDefined();
    });

    it("10. isCompleted defaults to false", () => {
        const { value } = taskSchema.validate({
            title: "First task",
        });

        expect(value.isCompleted).toBe(false);
    });

    it("11. isCompleted remains true", () => {
        const { value } = taskSchema.validate(
            { title: "First task", isCompleted: true },
            { abortEarly: false },
        );

        expect(value.isCompleted).toBe(true);
    });
});

//patchTaskSchema
describe("patch task object validation tests", () => {
    it("12. doesn't require a title.", () => {
        const { error } = patchTaskSchema.validate(
            { isCompleted: "false" },
            { abortEarly: false },
        );

        expect(error).toBeFalsy();
    });

    it("13. isCompleted remains undefined", () => {
        const { value } = patchTaskSchema.validate(
            {},
            { abortEarly: false },
        );

        expect(value.isCompleted).toBeUndefined();
    });
});
