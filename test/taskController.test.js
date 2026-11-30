require("dotenv").config();
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL; // point to the test database!
const prisma = require("../db/prisma");
const httpMocks = require("node-mocks-http");
const EventEmitter = require("events").EventEmitter;
const {
    index,
    show,
    create,
    update,
    deleteTask,
} = require("../controllers/taskController");

const waitForRouteHandlerCompletion = require("./waitForRouteHandlerCompletion");

// a few useful globals
let user1 = null;
let user2 = null;
let saveRes = null;
let saveData = null;
let saveTaskId = null;

beforeAll(async () => {
    // clear database
    await prisma.task.deleteMany(); // delete all tasks
    await prisma.user.deleteMany(); // delete all users
    user1 = await prisma.user.create({
        data: {
            name: "Bob",
            email: "bob@sample.com", hashedPassword: "nonsense"
        }
    });
    user2 = await prisma.user.create({
        data: {
            name: "Alice",
            email: "alice@sample.com", hashedPassword: "nonsense"
        }
    });
});

afterAll(async () => {
    await prisma.$disconnect();
});

//Test
describe("testing task creation", () => {
    it("14. cant create a task without a user id", async () => {
        expect.assertions(1);

        const req = httpMocks.createRequest({
            method: "POST",
            body: { title: "first task" },
        });
        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        try {
            await waitForRouteHandlerCompletion(create, req, saveRes);
        } catch (e) {
            expect(e.name).toBe("TypeError");
        }
    });

    it("15. cant create a task with a bogus user id", async () => {
        expect.assertions(1);

        const req = httpMocks.createRequest({
            method: "POST",
            user: { id: 999999 },
            body: { title: "first task" },
        });

        saveRes = httpMocks.createResponse({
            eventEmitter: EventEmitter,
        });

        try {
            await waitForRouteHandlerCompletion(create, req, saveRes);
        } catch (e) {
            expect(e.name).toBe("PrismaClientKnownRequestError");
        }
    });

    it("16. Creates a task", async () => {
        const req = httpMocks.createRequest({
            method: "POST",
            user: { id: user1.id },
            body: { title: "first task" },
        });
        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        // be sure you pass the event emitter class
        await waitForRouteHandlerCompletion(create, req, saveRes);
        expect(saveRes.statusCode).toBe(201);
    });

    it("17. The object returned from the create() call has the expected title.", async () => {
        saveData = saveRes._getJSONData();
        expect(saveData.title).toBe("first task");
    });

    it("18. The object has the right value for isCompleted.", () => {
        expect(saveData.isCompleted).toBe(false);
    });

    it("19. The object does not have any value for userId.", () => {
        saveTaskId = saveData.id;
        expect(saveData.userId).toBeUndefined();
    });

    it("20. Can't get a list of tasks without a user id.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
            query: {},
        });

        saveRes = httpMocks.createResponse({
            eventEmitter: EventEmitter,
        });

        await index(req, saveRes);
        expect(saveRes.statusCode).toBe(401);
    });

    it("21. If you use user1's id on index() the call returns a 200 status.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
        });
        req.user = { id: user1.id };
        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(index, req, saveRes);
        expect(saveRes.statusCode).toBe(200);
    });

    it("22. The returned object has a tasks array of length 1.", async () => {
        saveData = saveRes._getJSONData(); // reusing saveRes
        expect(saveData.tasks.length).toBe(1);
    });

    it("23. The title in the first array object is as expected", async () => {
        expect(saveData.tasks[0].title).toBe("first task");
    });

    it("24. The first array object does not contain a userId.", () => {
        expect(saveData.tasks[0].userId).toBeUndefined();
    });

    it("25. User2 cannot access User1's tasks.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
        });
        req.user = { id: user2.id };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(index, req, saveRes);
        expect(saveRes.statusCode).toBe(404);
    });

    it("26. User1 can retrieve the created task.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
        });

        req.user = { id: user1.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(show, req, saveRes);
        expect(saveRes.statusCode).toBe(200);
    });

    it("27. User2 cannot retrieve User1's task.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
        });

        req.user = { id: user2.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(show, req, saveRes);
        expect(saveRes.statusCode).toBe(404);
    });

describe("testing update and delete of tasks", () => {
    it("28. User1 can update the task.", async () => {
        const req = httpMocks.createRequest({
            method: "PATCH",
            body: { isCompleted: true },
        });

        req.user = { id: user1.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(update, req, saveRes);
        expect(saveRes.statusCode).toBe(200);
    });

    it("29. User2 cannot update User1's task.", async () => {
        const req = httpMocks.createRequest({
            method: "PATCH",
            body: { isCompleted: false },
        });

        req.user = { id: user2.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(update, req, saveRes);
        expect(saveRes.statusCode).toBe(404);
    });

    it("30. User2 cannot delete User1's task.", async () => {
        const req = httpMocks.createRequest({
            method: "DELETE",
        });

        req.user = { id: user2.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(deleteTask, req, saveRes);
        expect(saveRes.statusCode).toBe(404);
    });

    it("31. User1 can delete the task.", async () => {
        const req = httpMocks.createRequest({
            method: "DELETE",
        });

        req.user = { id: user1.id };
        req.params = { id: saveTaskId.toString() };

        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(deleteTask, req, saveRes);
        expect(saveRes.statusCode).toBe(200);
    });

    it("32. User1's task list now returns a 404.", async () => {
        const req = httpMocks.createRequest({
            method: "GET",
        });

        req.user = { id: user1.id };
        saveRes = httpMocks.createResponse({ eventEmitter: EventEmitter });
        await waitForRouteHandlerCompletion(index, req, saveRes);
        expect(saveRes.statusCode).toBe(404);
    });
});
});