# Try PR Review in one minute

The sample pull request trims spaces from postal codes. The checkout
integration check passed on the reviewed commit. The scenario "An empty
postal code is rejected" has no linked check.

Which reported testcase would you link?

- `ShippingTests / trims a pasted postal code`
- `ShippingTests / rejects an empty postal code`

<details>
<summary>Check your answer</summary>

The second testcase matches the scenario. The passing trimming test covers
a different behavior.

</details>

## Try it in Workbench

1. In standalone Workbench, choose **Try PR Review** in the header. In
   VS Code, choose **OpenSpec Workbench: Try PR Review** in the Command
   Palette. Earlier releases display **Open Example**.
2. Select **rejects an empty postal code**, then **Save Sample Mapping**.
3. Choose **Copy PR summary**. The summary records the sample test and its
   result on the sample commit.

The exercise works with sample data, so you can use it without preparing a
project, a test report, or an agent.

What would stop you from using PR Review on your next real pull request?
Choose **Open Feedback Draft** when offered, or
[open an editable GitHub issue](https://github.com/VeryComplexAndLongName/OpenSpec-UI/issues/new?title=PR%20Review%20feedback&body=What%20would%20stop%20you%20from%20using%20PR%20Review%20on%20your%20next%20real%20pull%20request%3F).
