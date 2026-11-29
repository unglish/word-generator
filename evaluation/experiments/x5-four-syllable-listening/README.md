# Four-syllable read-aloud

Before starting, tell the coordinator if you already know how the experiment works or have seen earlier examples, answer keys, methods, results, or discussions about it. This applies to anyone reading aloud for you, too. Someone familiar with the experiment can give feedback separately.

Use the form number printed in your response CSV. Open only your assigned form. Each row contains two pronunciations. Read them aloud in order, or have another eligible person read them to you. Match each choice to its row number and enter **A**, **B**, or **either** for whichever sounds more natural as an English word.

[Form 1](blind.md) · [Form 2](blind-mirrored.md)

The edition printed on the form should match the edition in your CSV. Save the CSV with the row numbers intact when you finish.

## Assigning listeners

Confirm eligibility with the listener and any reader before sharing materials. Someone who worked on the experiment, saw the original sheet or key, or read the results or earlier discussion can give informed feedback. Keep that feedback separate from blind ratings.

Assign each new listener their own number in enrollment order. Give them only their assigned sheet and response CSV. Include the eligibility reminder printed by the command so they also know whom to ask if they choose a reader later. Listeners 1 and 2 already have files. From this packet directory, run the following command for listener 3.

~~~sh
python3 prepare.py --listener 3
~~~

The command prints the two paths, whether it created the CSV or found an existing one, and how many choices are filled. Reissue an existing CSV only to its original listener. If validation fails, check the original assignment and recover the correctly matched file before handoff. The command preserves the saved choices.
